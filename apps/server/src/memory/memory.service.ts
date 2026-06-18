import { Injectable, Logger } from '@nestjs/common';
import { AiService } from '../ai/ai.service.js';
import { TokenCounter } from '../ai/token/token-counter.js';
import { EmbeddingService } from '../embedding/embedding.service.js';
import { cosineSimilarity } from '../common/utils/similarity.js';
import type { HypaV3Data, HypaV3Settings, ProviderType } from '@anima/shared';
import type {
  Summary,
  HypaV3DataRuntime,
  MemoryProcessInput,
  MemoryProcessResult,
} from './memory.types.js';

const LOG_PREFIX = '[HypaV3]';
const MEMORY_PROMPT_TAG = 'Past Events Summary';
const MIN_CHATS_FOR_SIMILARITY = 3;
const SUMMARY_SEPARATOR = '\n\n';

const DEFAULT_SUMMARIZATION_PROMPT =
  '[Summarize the ongoing role story, It must also remove redundancy and unnecessary text and content from the output.]';

@Injectable()
export class MemoryService {
  private readonly logger = new Logger(MemoryService.name);

  constructor(
    private ai: AiService,
    private tokenCounter: TokenCounter,
    private embedding: EmbeddingService,
  ) {}

  /**
   * HypaV3 메모리 처리 메인 메서드
   * 절대 throw하지 않고 error 필드로 반환
   */
  async process(input: MemoryProcessInput): Promise<MemoryProcessResult> {
    const originalData = input.hypaV3Data;

    try {
      return await this.processMain(input);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      this.logger.error(`${LOG_PREFIX} 처리 실패: ${errorMsg}`);

      return {
        memoryPrompt: '',
        currentTokens: input.currentTokens,
        chatStartIndex: 0,
        hypaV3Data: originalData ?? { summaries: [] },
        error: errorMsg,
      };
    }
  }

  private async processMain(input: MemoryProcessInput): Promise<MemoryProcessResult> {
    const { messages, maxContextTokens, settings, providerConfig } = input;
    let { currentTokens } = input;

    // 설정 검증
    if (settings.recentMemoryRatio + settings.similarMemoryRatio > 1) {
      return {
        memoryPrompt: '',
        currentTokens,
        chatStartIndex: 0,
        hypaV3Data: input.hypaV3Data ?? { summaries: [] },
        error: `${LOG_PREFIX} recentMemoryRatio + similarMemoryRatio 합이 1을 초과합니다.`,
      };
    }

    // maxResponse 보정
    currentTokens -= input.maxResponse;

    // 기존 데이터 로드
    const data: HypaV3DataRuntime = input.hypaV3Data
      ? this.toRuntime(input.hypaV3Data)
      : { summaries: [] };

    // 고아 요약 정제
    if (!settings.preserveOrphanedMemory) {
      const messageIds = new Set(messages.map((m) => m.id));
      this.cleanOrphanedSummary(messageIds, data);
    }

    // 시작 인덱스 결정 (이미 요약된 메시지 건너뛰기)
    let startIdx = 0;
    if (data.summaries.length > 0) {
      const lastSummary = data.summaries.at(-1)!;
      const lastMemo = [...lastSummary.chatMemos].at(-1);
      const lastIndex = messages.findIndex((m) => m.id === lastMemo);

      if (lastIndex !== -1) {
        startIdx = lastIndex + 1;
        // 요약된 채팅의 토큰 차감
        for (let i = 0; i < startIdx; i++) {
          currentTokens -= this.countMessageTokens(messages[i].content, providerConfig.provider);
        }
      }
    }

    this.logger.debug(`${LOG_PREFIX} 시작 인덱스: ${startIdx}`);

    // 메모리 토큰 예약
    const emptyMemoryTokens = this.countMessageTokens(
      this.wrapWithXml(MEMORY_PROMPT_TAG, ''),
      providerConfig.provider,
    );
    const memoryTokens = Math.floor(maxContextTokens * settings.memoryTokensRatio);
    const shouldReserveMemoryTokens =
      data.summaries.length > 0 || currentTokens > maxContextTokens;
    let availableMemoryTokens = shouldReserveMemoryTokens
      ? memoryTokens - emptyMemoryTokens
      : 0;

    if (shouldReserveMemoryTokens) {
      currentTokens += memoryTokens;
    }

    // ── 요약 단계 ──
    const summarizationMode = currentTokens > maxContextTokens;
    const targetTokens = maxContextTokens * (1 - settings.extraSummarizationRatio);
    const toSummarizeArray: Array<{ id: string; role: string; content: string }[]> = [];

    let summarizeIdx = startIdx;

    while (currentTokens > targetTokens) {
      // 최소 메시지 수 보장
      if (messages.length - summarizeIdx <= MIN_CHATS_FOR_SIMILARITY) {
        if (currentTokens <= maxContextTokens) break;
        return {
          memoryPrompt: '',
          currentTokens,
          chatStartIndex: startIdx,
          hypaV3Data: this.toSerializable(data),
          error: `${LOG_PREFIX} 더 이상 요약할 수 없음: 토큰(${currentTokens}) > 최대(${maxContextTokens}), 최소 ${MIN_CHATS_FOR_SIMILARITY}개 메시지 필요`,
        };
      }

      const toSummarize: Array<{ id: string; role: string; content: string }> = [];
      let toSummarizeTokens = 0;
      let currentIndex = summarizeIdx;

      while (
        toSummarize.length < settings.maxChatsPerSummary &&
        currentIndex < messages.length - MIN_CHATS_FOR_SIMILARITY
      ) {
        const msg = messages[currentIndex];
        const msgTokens = this.countMessageTokens(msg.content, providerConfig.provider);

        toSummarizeTokens += msgTokens;

        let shouldSummarize = true;

        if (msg.content.trim().length === 0) {
          shouldSummarize = false;
        }

        if (settings.doNotSummarizeUserMessage && msg.role === 'user') {
          shouldSummarize = false;
        }

        if (shouldSummarize) {
          toSummarize.push(msg);
        }

        currentIndex++;
      }

      // targetTokens 미만으로 내려가는 것 방지 (maxContext 이하인 경우)
      if (
        currentTokens <= maxContextTokens &&
        currentTokens - toSummarizeTokens < targetTokens
      ) {
        break;
      }

      if (toSummarize.length > 0) {
        toSummarizeArray.push([...toSummarize]);
      }

      currentTokens -= toSummarizeTokens;
      summarizeIdx = currentIndex;
    }

    // 요약 실행
    if (toSummarizeArray.length > 0) {
      this.logger.log(`${LOG_PREFIX} ${toSummarizeArray.length}개 배치 요약 시작`);

      for (let i = 0; i < toSummarizeArray.length; i++) {
        const batch = toSummarizeArray[i];
        try {
          const summaryText = await this.summarize(batch, settings, input.subModelConfig);

          data.summaries.push({
            text: summaryText,
            chatMemos: new Set(batch.map((m) => m.id)),
            isImportant: false,
            categoryId: undefined,
            tags: [],
          });
        } catch (err) {
          const errorMsg = err instanceof Error ? err.message : String(err);
          this.logger.error(`${LOG_PREFIX} 요약 실패: ${errorMsg}`);
          return {
            memoryPrompt: '',
            currentTokens,
            chatStartIndex: startIdx,
            hypaV3Data: this.toSerializable(data),
            error: `${LOG_PREFIX} 요약 실패: ${errorMsg}`,
          };
        }
      }
    }

    // startIdx 업데이트
    startIdx = summarizeIdx;

    this.logger.debug(
      `${LOG_PREFIX} 요약 ${summarizationMode ? '완료' : '건너뜀'} — 토큰: ${currentTokens}, 가용 메모리: ${availableMemoryTokens}`,
    );

    // 요약본 없으면 조기 리턴
    if (data.summaries.length === 0) {
      return {
        memoryPrompt: '',
        currentTokens,
        chatStartIndex: startIdx,
        hypaV3Data: this.toSerializable(data),
      };
    }

    // ── 메모리 선택 단계 ──
    const selectedSummaries: Summary[] = [];
    const randomMemoryRatio =
      1 - settings.recentMemoryRatio - settings.similarMemoryRatio;

    // A. 중요 표시 요약
    const selectedImportantSummaries: Summary[] = [];
    for (const summary of data.summaries) {
      if (summary.isImportant) {
        const tokens = this.countSummaryTokens(summary.text, providerConfig.provider);
        if (tokens > availableMemoryTokens) break;
        selectedImportantSummaries.push(summary);
        availableMemoryTokens -= tokens;
      }
    }
    selectedSummaries.push(...selectedImportantSummaries);

    // B. 최근 메모리
    const reservedRecentTokens = Math.floor(availableMemoryTokens * settings.recentMemoryRatio);
    let consumedRecentTokens = 0;
    const selectedRecentSummaries: Summary[] = [];

    if (settings.recentMemoryRatio > 0) {
      const unusedSummaries = data.summaries.filter((s) => !selectedSummaries.includes(s));

      for (let i = unusedSummaries.length - 1; i >= 0; i--) {
        const summary = unusedSummaries[i];
        const tokens = this.countSummaryTokens(summary.text, providerConfig.provider);

        if (tokens + consumedRecentTokens > reservedRecentTokens) break;

        selectedRecentSummaries.push(summary);
        consumedRecentTokens += tokens;
      }

      selectedSummaries.push(...selectedRecentSummaries);
    }

    // C. 유사도 기반
    let reservedSimilarTokens = Math.floor(availableMemoryTokens * settings.similarMemoryRatio);
    let consumedSimilarTokens = 0;
    const selectedSimilarSummaries: Summary[] = [];

    if (settings.similarMemoryRatio > 0) {
      // 랜덤 비율이 없으면 최근 미사용 토큰을 유사도에 할당
      if (randomMemoryRatio <= 0) {
        reservedSimilarTokens += reservedRecentTokens - consumedRecentTokens;
      }

      const unusedSummaries = data.summaries.filter((s) => !selectedSummaries.includes(s));

      if (unusedSummaries.length > 0 && input.voyageApiKey) {
        try {
          const result = await this.selectSimilarSummaries(
            unusedSummaries,
            messages.slice(-MIN_CHATS_FOR_SIMILARITY),
            input.voyageApiKey,
            reservedSimilarTokens,
            providerConfig.provider,
          );

          selectedSimilarSummaries.push(...result.selected);
          consumedSimilarTokens = result.consumedTokens;
          selectedSummaries.push(...selectedSimilarSummaries);
        } catch (err) {
          this.logger.warn(
            `${LOG_PREFIX} 유사도 검색 실패, 건너뜀: ${err instanceof Error ? err.message : err}`,
          );
        }
      }
    }

    // D. 랜덤 메모리
    let reservedRandomTokens = Math.floor(availableMemoryTokens * randomMemoryRatio);
    let consumedRandomTokens = 0;
    const selectedRandomSummaries: Summary[] = [];

    if (randomMemoryRatio > 0) {
      // 미사용 토큰 재활용
      reservedRandomTokens += (reservedRecentTokens - consumedRecentTokens);
      reservedRandomTokens += (reservedSimilarTokens - consumedSimilarTokens);

      const unusedSummaries = data.summaries
        .filter((s) => !selectedSummaries.includes(s))
        .sort(() => Math.random() - 0.5);

      for (const summary of unusedSummaries) {
        const tokens = this.countSummaryTokens(summary.text, providerConfig.provider);

        if (tokens + consumedRandomTokens > reservedRandomTokens) continue;

        selectedRandomSummaries.push(summary);
        consumedRandomTokens += tokens;
      }

      selectedSummaries.push(...selectedRandomSummaries);
    }

    // 시간순 정렬
    selectedSummaries.sort(
      (a, b) => data.summaries.indexOf(a) - data.summaries.indexOf(b),
    );

    // 최종 메모리 프롬프트 생성
    const memoryPrompt = this.wrapWithXml(
      MEMORY_PROMPT_TAG,
      selectedSummaries.map((s) => s.text).join(SUMMARY_SEPARATOR),
    );
    const realMemoryTokens = this.countMessageTokens(memoryPrompt, providerConfig.provider);

    // 예약 토큰 정산
    if (shouldReserveMemoryTokens) {
      currentTokens -= memoryTokens;
    }
    currentTokens += realMemoryTokens;

    // 메트릭 저장
    data.metrics = {
      lastImportantSummaries: selectedImportantSummaries.map((s) =>
        data.summaries.indexOf(s),
      ),
      lastRecentSummaries: selectedRecentSummaries.map((s) =>
        data.summaries.indexOf(s),
      ),
      lastSimilarSummaries: selectedSimilarSummaries.map((s) =>
        data.summaries.indexOf(s),
      ),
      lastRandomSummaries: selectedRandomSummaries.map((s) =>
        data.summaries.indexOf(s),
      ),
    };

    this.logger.log(
      `${LOG_PREFIX} 메모리 선택 완료 — 중요: ${selectedImportantSummaries.length}, 최근: ${selectedRecentSummaries.length}, 유사: ${selectedSimilarSummaries.length}, 랜덤: ${selectedRandomSummaries.length}`,
    );

    return {
      memoryPrompt,
      currentTokens,
      chatStartIndex: startIdx,
      hypaV3Data: this.toSerializable(data),
    };
  }

  // ── 요약 ──

  private async summarize(
    batch: Array<{ role: string; content: string }>,
    settings: HypaV3Settings,
    subModelConfig: { provider: ProviderType; model: string; apiKey: string; baseUrl?: string },
  ): Promise<string> {
    const strMessages = batch
      .map((m) => `${m.role}: ${m.content}`)
      .join('\n');

    const prompt =
      settings.summarizationPrompt.trim() === ''
        ? DEFAULT_SUMMARIZATION_PROMPT
        : settings.summarizationPrompt;

    // {{slot}} 치환
    const finalPrompt = prompt.includes('{{slot}}')
      ? prompt.replaceAll('{{slot}}', strMessages)
      : prompt;

    const messages = prompt.includes('{{slot}}')
      ? [{ role: 'user' as const, content: finalPrompt }]
      : [
          { role: 'user' as const, content: strMessages },
          { role: 'system' as const, content: finalPrompt },
        ];

    const result = await this.ai.generate(subModelConfig.provider, messages, {
      model: subModelConfig.model,
      apiKey: subModelConfig.apiKey,
      baseUrl: subModelConfig.baseUrl,
      temperature: 0,
      maxTokens: 8192,
    });

    if (!result.content || result.content.trim().length === 0) {
      throw new Error('빈 요약 반환');
    }

    // <think> 태그 제거
    return result.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  }

  // ── 유사도 기반 메모리 선택 ──

  private async selectSimilarSummaries(
    unusedSummaries: Summary[],
    recentMessages: Array<{ content: string }>,
    voyageApiKey: string,
    tokenBudget: number,
    provider: ProviderType,
  ): Promise<{ selected: Summary[]; consumedTokens: number }> {
    // 요약을 청크로 분할
    const chunks: Array<{ text: string; summary: Summary }> = [];
    for (const summary of unusedSummaries) {
      const parts = summary.text
        .split('\n\n')
        .filter((p) => p.trim().length > 0);

      for (const part of parts) {
        chunks.push({ text: part.trim(), summary });
      }
    }

    if (chunks.length === 0) return { selected: [], consumedTokens: 0 };

    // 청크 임베딩
    const chunkEmbeddings = await this.embedding.embedBatch(
      chunks.map((c) => c.text),
      voyageApiKey,
    );

    // 최근 메시지 쿼리 구성
    const recentChats = recentMessages.filter((m) => m.content.trim().length > 0);
    const queries: Array<{ content: string; weight: number }> = [];

    for (let i = 0; i < recentChats.length; i++) {
      const subQueries = recentChats[i].content
        .split('\n\n')
        .filter((p) => p.trim().length > 0);

      const weight =
        (i + 1) /
        ((recentChats.length * (recentChats.length + 1)) / 2) /
        subQueries.length;

      for (const sub of subQueries) {
        queries.push({ content: sub, weight });
      }
    }

    if (queries.length === 0) return { selected: [], consumedTokens: 0 };

    // 쿼리 임베딩
    const queryEmbeddings = await this.embedding.embedBatch(
      queries.map((q) => q.content),
      voyageApiKey,
    );

    // 각 쿼리별 유사도 스코어 계산
    const scoredLists: [number, number][][] = [];
    for (let qi = 0; qi < queryEmbeddings.length; qi++) {
      const qEmb = queryEmbeddings[qi].embedding;
      const scored: [number, number][] = chunks.map((_, ci) => [
        ci,
        cosineSimilarity(qEmb, chunkEmbeddings[ci].embedding),
      ]);
      scored.sort((a, b) => b[1] - a[1]);
      scoredLists.push(scored);
    }

    // simpleCC (가중 합산)
    const chunkScores = new Map<number, number>();
    for (let li = 0; li < scoredLists.length; li++) {
      const weight = queries[li].weight;
      for (const [chunkIdx, score] of scoredLists[li]) {
        chunkScores.set(chunkIdx, (chunkScores.get(chunkIdx) ?? 0) + score * weight);
      }
    }

    // 청크 → 요약 RRF (childToParentRRF)
    const rankedChunks = Array.from(chunkScores.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([idx]) => idx);

    const summaryScores = new Map<Summary, number>();
    const k = 60;
    for (let rank = 0; rank < rankedChunks.length; rank++) {
      const summary = chunks[rankedChunks[rank]].summary;
      const rrfTerm = 1 / (k + rank + 1);
      summaryScores.set(summary, (summaryScores.get(summary) ?? 0) + rrfTerm);
    }

    const rankedSummaries = Array.from(summaryScores.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([summary]) => summary);

    // 토큰 예산 내에서 선택
    const selected: Summary[] = [];
    let consumedTokens = 0;

    for (const summary of rankedSummaries) {
      const tokens = this.countSummaryTokens(summary.text, provider);
      if (tokens + consumedTokens > tokenBudget) break;
      selected.push(summary);
      consumedTokens += tokens;
    }

    return { selected, consumedTokens };
  }

  // ── 유틸리티 ──

  private countMessageTokens(content: string, provider: ProviderType): number {
    return this.tokenCounter.count(content, provider) + 4;
  }

  private countSummaryTokens(text: string, provider: ProviderType): number {
    return this.countMessageTokens(text + SUMMARY_SEPARATOR, provider);
  }

  private wrapWithXml(tag: string, content: string): string {
    return `<${tag}>\n${content}\n</${tag}>`;
  }

  private toRuntime(data: HypaV3Data): HypaV3DataRuntime {
    return {
      ...data,
      summaries: data.summaries.map((s) => ({
        ...s,
        chatMemos: new Set(s.chatMemos.filter((m) => m != null)),
      })),
    };
  }

  private toSerializable(data: HypaV3DataRuntime): HypaV3Data {
    return {
      ...data,
      summaries: data.summaries.map((s) => ({
        ...s,
        chatMemos: [...s.chatMemos],
      })),
    };
  }

  private cleanOrphanedSummary(messageIds: Set<string>, data: HypaV3DataRuntime): void {
    const originalLength = data.summaries.length;

    data.summaries = data.summaries.filter((summary) => {
      for (const memo of summary.chatMemos) {
        if (!messageIds.has(memo)) return false;
      }
      return true;
    });

    const removed = originalLength - data.summaries.length;
    if (removed > 0) {
      this.logger.debug(`${LOG_PREFIX} 고아 요약 ${removed}개 제거`);
    }
  }
}
