import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import { TaskRateLimiter } from '../common/utils/task-rate-limiter.js';

export interface EmbeddingResult {
  embedding: number[];
  dimensions: number;
}

const VOYAGE_MODEL = 'voyage-3-large';
const VOYAGE_URL = 'https://api.voyageai.com/v1/embeddings';
const BATCH_SIZE = 50;
const CACHE_TTL = 86400; // 24시간

@Injectable()
export class EmbeddingService {
  private readonly logger = new Logger(EmbeddingService.name);
  private readonly rateLimiter = new TaskRateLimiter({
    tasksPerMinute: 50,
    maxConcurrentTasks: 10,
  });

  constructor(private redis: RedisService) {}

  /** 단일 텍스트 임베딩 */
  async embed(text: string, apiKey: string): Promise<EmbeddingResult> {
    const results = await this.embedBatch([text], apiKey);
    return results[0];
  }

  /** 배치 텍스트 임베딩 (캐시 미스만 API 호출) */
  async embedBatch(texts: string[], apiKey: string): Promise<EmbeddingResult[]> {
    if (texts.length === 0) return [];

    const results = new Array<EmbeddingResult | null>(texts.length).fill(null);
    const uncachedIndices: number[] = [];

    // 1. 캐시 조회
    const client = this.redis.getClient();
    if (client) {
      await Promise.all(
        texts.map(async (text, i) => {
          try {
            const cached = await client.get(this.cacheKey(text));
            if (cached) {
              results[i] = JSON.parse(cached);
            } else {
              uncachedIndices.push(i);
            }
          } catch {
            uncachedIndices.push(i);
          }
        }),
      );
    } else {
      // Redis 불가 → 전부 API 호출
      uncachedIndices.push(...texts.map((_, i) => i));
    }

    if (uncachedIndices.length === 0) return results as EmbeddingResult[];

    // 2. 미캐싱 텍스트를 배치로 API 호출
    const uncachedTexts = uncachedIndices.map((i) => texts[i]);
    const chunks = this.chunkArray(uncachedTexts, BATCH_SIZE);

    let offset = 0;
    for (const chunk of chunks) {
      const taskResult = await this.rateLimiter.executeTask(() =>
        this.callVoyageApi(chunk, apiKey),
      );

      if (!taskResult.success || !taskResult.data) {
        throw taskResult.error ?? new Error('VoyageAI 임베딩 실패');
      }

      const embeddings = taskResult.data;

      for (let j = 0; j < embeddings.length; j++) {
        const originalIndex = uncachedIndices[offset + j];
        results[originalIndex] = embeddings[j];

        // 캐시 저장 (비동기, 실패 무시)
        if (client) {
          client
            .setex(
              this.cacheKey(texts[originalIndex]),
              CACHE_TTL,
              JSON.stringify(embeddings[j]),
            )
            .catch(() => {});
        }
      }

      offset += chunk.length;
    }

    return results as EmbeddingResult[];
  }

  private async callVoyageApi(texts: string[], apiKey: string): Promise<EmbeddingResult[]> {
    const res = await fetch(VOYAGE_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ input: texts, model: VOYAGE_MODEL }),
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      const error = await res.text();
      throw new Error(`VoyageAI API error (${res.status}): ${error}`);
    }

    const data = await res.json();
    if (!data?.data) {
      throw new Error('VoyageAI API: 잘못된 응답 형식');
    }

    return data.data.map((item: any) => ({
      embedding: item.embedding,
      dimensions: item.embedding.length,
    }));
  }

  private cacheKey(text: string): string {
    return `embedding:${VOYAGE_MODEL}:${this.simpleHash(text)}`;
  }

  private simpleHash(text: string): string {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }
}
