import { Injectable, Logger } from '@nestjs/common';
import { Tokenizer } from '@huggingface/tokenizers';
import { encoding_for_model, type TiktokenModel } from 'tiktoken';
import * as fs from 'fs';
import * as path from 'path';
import type { ChatMessage } from '../providers/provider.interface.js';
import type { ProviderType } from '@anima/shared';

@Injectable()
export class TokenCounter {
  private readonly logger = new Logger(TokenCounter.name);

  private gemmaTokenizer: Tokenizer | null = null;
  private tiktokenEncoder: ReturnType<typeof encoding_for_model> | null = null;

  // ── Gemma (Gemini용) ──

  private ensureGemma(): Tokenizer {
    if (this.gemmaTokenizer) return this.gemmaTokenizer;

    const tokenizerPath = path.resolve(
      process.cwd(),
      'src',
      'ai',
      'token',
      'gemma',
      'tokenizer.json',
    );
    const json = fs.readFileSync(tokenizerPath, 'utf-8');
    this.gemmaTokenizer = new Tokenizer(JSON.parse(json), {});
    this.logger.log('Gemma 토크나이저 초기화 완료');
    return this.gemmaTokenizer;
  }

  private countGemma(text: string): number {
    const tokenizer = this.ensureGemma();
    const encoded = tokenizer.encode(text);
    return encoded.ids.length;
  }

  // ── Tiktoken (OpenAI용) ──

  private ensureTiktoken(): ReturnType<typeof encoding_for_model> {
    if (this.tiktokenEncoder) return this.tiktokenEncoder;

    this.tiktokenEncoder = encoding_for_model('gpt-4o' as TiktokenModel);
    this.logger.log('Tiktoken 토크나이저 초기화 완료');
    return this.tiktokenEncoder;
  }

  private countTiktoken(text: string): number {
    const encoder = this.ensureTiktoken();
    return encoder.encode(text).length;
  }

  // ── 공개 API ──

  /** 프로바이더에 맞는 토크나이저로 토큰 수 계산 */
  count(text: string, provider: ProviderType = 'openai-compatible'): number {
    if (!text) return 0;

    try {
      if (provider === 'google') {
        return this.countGemma(text);
      }
      return this.countTiktoken(text);
    } catch (e) {
      this.logger.warn(`토크나이저 실패, 추정값 사용: ${e}`);
      return this.estimateFallback(text);
    }
  }

  /** 메시지 배열의 총 토큰 수 */
  countMessages(
    messages: ChatMessage[],
    provider: ProviderType = 'openai-compatible',
  ): number {
    let total = 0;
    for (const msg of messages) {
      total += this.count(msg.content, provider) + 4;
    }
    return total;
  }

  /** 가용 토큰 계산 */
  calculateAvailable(
    maxContext: number,
    systemTokens: number,
    maxOutput: number,
  ): number {
    return Math.max(0, maxContext - systemTokens - maxOutput);
  }

  /** 추정 폴백 (토크나이저 실패 시) */
  private estimateFallback(text: string): number {
    let tokens = 0;
    for (const char of text) {
      tokens += char.charCodeAt(0) > 0x2e80 ? 0.5 : 0.25;
    }
    return Math.ceil(tokens);
  }
}
