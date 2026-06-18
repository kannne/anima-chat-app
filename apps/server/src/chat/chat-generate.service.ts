import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiService } from '../ai/ai.service.js';
import { PromptBuilder } from '../ai/prompt/prompt-builder.js';
import { TokenCounter } from '../ai/token/token-counter.js';
import { MemoryService } from '../memory/memory.service.js';
import { TranslationService } from '../translation/translation.service.js';
import type { PromptItem, PromptContext } from '../ai/prompt/prompt.types.js';
import type { ProviderType, HypaV3Data, HypaV3Settings } from '@anima/shared';
import { DEFAULT_HYPA_V3_SETTINGS } from '@anima/shared';

@Injectable()
export class ChatGenerateService {
  private readonly logger = new Logger(ChatGenerateService.name);

  constructor(
    private prisma: PrismaService,
    private ai: AiService,
    private promptBuilder: PromptBuilder,
    private tokenCounter: TokenCounter,
    private memory: MemoryService,
    private translation: TranslationService,
  ) {}

  /**
   * 유저 메시지 저장 → 프롬프트 조립 → AI 응답 생성 → 응답 저장
   * 전체 파이프라인을 하나로 연결
   */
  async generate(chatId: string, userContent: string) {
    // 1. 채팅 + 캐릭터 조회
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
      include: { character: true },
    });
    if (!chat) throw new NotFoundException('채팅을 찾을 수 없습니다');

    // 2. 유저 메시지 저장
    await this.prisma.message.create({
      data: { chatId, role: 'user', content: userContent },
    });

    // 3. 대화 히스토리 로드 (유저 메시지 저장 후)
    const messages = await this.prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: 'asc' },
    });

    // 4~9. 공통 프롬프트 조립
    const assembled = await this.buildPrompt(chat, messages);

    // 10. AI 호출
    const result = await this.ai.generate(assembled.provider, assembled.messages, {
      model: assembled.model,
      apiKey: assembled.apiKey,
      baseUrl: assembled.baseUrl,
      temperature: assembled.temperature,
      maxTokens: assembled.maxTokens,
    });

    // 11. 어시스턴트 응답 저장
    const assistantMessage = await this.prisma.message.create({
      data: { chatId, role: 'assistant', content: result.content },
    });

    // 12. 자동 번역 (설정 시)
    if (assembled.config.translation && (assembled.config.translation as any).autoTranslate) {
      this.translation.translateMessage(assistantMessage.id).catch((err) => {
        this.logger.warn(`자동 번역 실패: ${err instanceof Error ? err.message : err}`);
      });
    }

    return {
      message: assistantMessage,
      usage: {
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        model: result.model,
      },
    };
  }

  /**
   * 리롤 — 마지막 assistant 응답을 새로 생성 (DB 저장 안 함)
   * 프론트에서 swipe 관리 후 PATCH /messages/:id로 확정
   */
  async regenerate(chatId: string) {
    // 1. 채팅 + 캐릭터 조회
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
      include: { character: true },
    });
    if (!chat) throw new NotFoundException('채팅을 찾을 수 없습니다');

    // 2. 대화 히스토리 로드
    const messages = await this.prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: 'asc' },
    });

    if (messages.length === 0) throw new NotFoundException('메시지가 없습니다');

    // 마지막 assistant 메시지 ID (프론트에서 swipe 확정 시 필요)
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
    if (!lastAssistant) throw new NotFoundException('리롤할 응답이 없습니다');

    // 3~9: generate와 동일한 파이프라인 (user 저장/응답 저장 제외)
    const assembled = await this.buildPrompt(chat, messages);

    // 10. AI 호출
    const result = await this.ai.generate(assembled.provider, assembled.messages, {
      model: assembled.model,
      apiKey: assembled.apiKey,
      baseUrl: assembled.baseUrl,
      temperature: assembled.temperature,
      maxTokens: assembled.maxTokens,
    });

    return {
      messageId: lastAssistant.id,
      content: result.content,
      usage: {
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        model: result.model,
      },
    };
  }

  /**
   * 프롬프트 조립 파이프라인 (generate, regenerate 공용)
   */
  private async buildPrompt(
    chat: { id: string; characterId: string; character: { name: string; description: string }; hypaV3Data?: any },
    messages: Array<{ id: string; chatId: string; role: string; content: string; createdAt: Date; updatedAt: Date }>,
  ) {
    const settings = await this.prisma.settings.findUnique({ where: { id: 'default' } });
    const config = (settings?.value as Record<string, any>) ?? {};
    const provider = (config.provider ?? 'openai-compatible') as ProviderType;
    const apiKey = config.apiKey ?? '';
    const model = config.model ?? 'gpt-4o-mini';
    const baseUrl = config.baseUrl;
    const temperature = config.temperature ?? 0.8;
    const maxTokens = config.maxTokens ?? 300;
    const maxContext = config.maxContext ?? 8000;

    const template = await this.prisma.promptTemplate.findFirst({
      where: { isDefault: true },
    }) ?? await this.prisma.promptTemplate.findFirst();

    const promptItems: PromptItem[] = (template?.items as unknown as PromptItem[]) ?? this.defaultPromptItems();

    // 로어북 매칭
    const lorebooks = await this.prisma.lorebook.findMany({
      where: { characterId: chat.characterId },
      include: { entries: true },
    });

    const recentText = messages.slice(-10).map((m) => m.content).join(' ');
    const matchedEntries: string[] = [];
    for (const lb of lorebooks) {
      for (const entry of lb.entries) {
        if (entry.alwaysActive) {
          matchedEntries.push(entry.contents);
          continue;
        }
        if (entry.activationKeys.some((key) => recentText.toLowerCase().includes(key.toLowerCase()))) {
          matchedEntries.push(entry.contents);
        }
      }
    }

    // HypaV3 메모리
    let memoryPrompt = '';
    let chatStartIndex = 0;
    const hypaV3Settings = config.hypaV3 as HypaV3Settings | undefined;

    if (hypaV3Settings) {
      const systemTokens =
        this.tokenCounter.count(chat.character.description + '\n' + matchedEntries.join('\n'), provider) + 100;
      const historyTokens = messages.reduce(
        (sum, m) => sum + this.tokenCounter.count(m.content, provider) + 4, 0,
      );
      const subModel = config.subModel as
        | { provider: ProviderType; model: string; apiKey: string; baseUrl?: string }
        | undefined;

      const memoryResult = await this.memory.process({
        chatId: chat.id,
        messages: messages.map((m) => ({ id: m.id, role: m.role, content: m.content })),
        currentTokens: systemTokens + historyTokens,
        maxContextTokens: maxContext,
        maxResponse: maxTokens,
        hypaV3Data: chat.hypaV3Data as HypaV3Data | null,
        settings: { ...DEFAULT_HYPA_V3_SETTINGS, ...hypaV3Settings },
        providerConfig: { provider, model, apiKey, baseUrl },
        subModelConfig: subModel ?? { provider, model, apiKey, baseUrl },
        voyageApiKey: (config.voyageApiKey as string) ?? process.env.VOYAGEAI_API_KEY ?? '',
      });

      memoryPrompt = memoryResult.memoryPrompt;
      chatStartIndex = memoryResult.chatStartIndex;

      if (memoryResult.error) {
        this.logger.warn(`HypaV3 경고: ${memoryResult.error}`);
      }
    }

    const ctx: PromptContext = {
      characterName: chat.character.name,
      characterDescription: chat.character.description,
      userName: 'User',
      userDescription: '',
      chatHistory: messages.slice(chatStartIndex).map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
      lorebookEntries: matchedEntries,
      memory: memoryPrompt,
      authorNote: '',
    };

    const assembled = this.promptBuilder.build(promptItems, ctx);

    return { messages: assembled, provider, model, apiKey, baseUrl, temperature, maxTokens, config };
  }

  /** 프롬프트 템플릿이 없을 때 기본 구조 */
  private defaultPromptItems(): PromptItem[] {
    return [
      { type: 'plain', type2: 'main', text: 'You are {{char}}, a character in a roleplay. Stay in character and respond naturally.', role: 'system' },
      { type: 'description', innerFormat: '{{slot}}' },
      { type: 'persona', innerFormat: '[User: {{user}}]\n{{slot}}' },
      { type: 'lorebook' },
      { type: 'memory' },
      { type: 'chat', rangeStart: 0, rangeEnd: 'end' },
    ] as PromptItem[];
  }
}
