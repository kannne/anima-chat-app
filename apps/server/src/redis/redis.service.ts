import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private redis: Redis | null = null;
  private connectionDisabled = false;

  async onModuleInit(): Promise<void> {
    const url = process.env.REDIS_URL;
    if (!url) {
      this.logger.warn('REDIS_URL 미설정 — Redis 비활성화');
      this.connectionDisabled = true;
      return;
    }

    try {
      this.redis = new Redis(url, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        connectTimeout: 10000,
        commandTimeout: 5000,
        enableOfflineQueue: true,
        family: 4,
      });

      this.redis.on('error', (err) => {
        if (!this.connectionDisabled) {
          this.logger.warn(`Redis 연결 에러: ${err.message}`);
          this.disableConnection();
        }
      });

      this.redis.on('ready', () => {
        this.logger.log('Redis 연결 성공');
      });

      // 3초 타임아웃으로 연결 시도
      const connectPromise = this.redis.connect();
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Connection timeout')), 3000),
      );

      await Promise.race([connectPromise, timeoutPromise]);
      await this.redis.ping();
    } catch (err) {
      this.logger.warn(`Redis 연결 실패 — 비활성화: ${err instanceof Error ? err.message : err}`);
      this.disableConnection();
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redis) {
      try {
        await this.redis.quit();
      } catch {
        // 조용히 무시
      }
      this.redis = null;
    }
  }

  get isAvailable(): boolean {
    return !this.connectionDisabled && this.redis?.status === 'ready';
  }

  getClient(): Redis | null {
    if (!this.isAvailable) return null;
    return this.redis;
  }

  private disableConnection(): void {
    this.connectionDisabled = true;
    if (this.redis) {
      try {
        this.redis.disconnect();
      } catch {
        // 조용히 무시
      }
      this.redis = null;
    }
  }
}
