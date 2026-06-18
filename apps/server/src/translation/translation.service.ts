import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiService } from '../ai/ai.service.js';
import type { ProviderType } from '@anima/shared';

const DEFAULT_TRANSLATION_PROMPT =
  'You are a translator. Translate the following text into {{targetLang}}. Output only the translation, nothing else.';

@Injectable()
export class TranslationService {
  private readonly logger = new Logger(TranslationService.name);

  constructor(
    private prisma: PrismaService,
    private ai: AiService,
  ) {}

  /**
   * 단일 메시지 번역 (보조모델 사용)
   * 번역 결과를 translatedContent에 저장하고 반환
   */
  async translateMessage(messageId: string): Promise<{ id: string; translatedContent: string }> {
    const message = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!message) throw new NotFoundException('메시지를 찾을 수 없습니다');

    if (!message.content.trim()) {
      return { id: messageId, translatedContent: '' };
    }

    const config = await this.getTranslationConfig();
    const translated = await this.translate(message.content, config);

    await this.prisma.message.update({
      where: { id: messageId },
      data: { translatedContent: translated },
    });

    return { id: messageId, translatedContent: translated };
  }

  /**
   * 텍스트 번역 (내부용 — ChatGenerateService에서도 사용)
   */
  async translateText(text: string): Promise<string> {
    if (!text.trim()) return '';
    const config = await this.getTranslationConfig();
    return this.translate(text, config);
  }

  /**
   * 메시지 수정 시 재번역
   * content가 변경되었고 기존 번역이 있으면 재번역
   */
  async retranslateIfNeeded(
    messageId: string,
    newContent: string,
    oldContent: string,
  ): Promise<void> {
    // content가 안 바뀌었으면 스킵
    if (newContent === oldContent) return;

    // 기존에 번역이 있었던 메시지만 재번역
    const message = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!message?.translatedContent) return;

    try {
      const config = await this.getTranslationConfig();
      const translated = await this.translate(newContent, config);

      await this.prisma.message.update({
        where: { id: messageId },
        data: { translatedContent: translated },
      });
    } catch (err) {
      this.logger.warn(`재번역 실패 (messageId: ${messageId}): ${err instanceof Error ? err.message : err}`);
    }
  }

  private async translate(
    text: string,
    config: TranslationConfig,
  ): Promise<string> {
    const prompt = (config.translationPrompt || DEFAULT_TRANSLATION_PROMPT)
      .replaceAll('{{targetLang}}', config.targetLang);

    const result = await this.ai.generate(config.provider, [
      { role: 'system', content: prompt },
      { role: 'user', content: text },
    ], {
      model: config.model,
      apiKey: config.apiKey,
      baseUrl: config.baseUrl,
      temperature: 0,
      maxTokens: 4096,
    });

    return result.content.trim();
  }

  private async getTranslationConfig(): Promise<TranslationConfig> {
    const settings = await this.prisma.settings.findUnique({ where: { id: 'default' } });
    const config = (settings?.value as Record<string, any>) ?? {};

    // subModel 설정 우선, 없으면 메인 모델 사용
    const subModel = config.subModel as Record<string, any> | undefined;
    const translation = config.translation as Record<string, any> | undefined;

    return {
      provider: (subModel?.provider ?? config.provider ?? 'openai-compatible') as ProviderType,
      model: subModel?.model ?? config.model ?? 'gpt-4o-mini',
      apiKey: subModel?.apiKey ?? config.apiKey ?? '',
      baseUrl: subModel?.baseUrl ?? config.baseUrl,
      targetLang: translation?.targetLang ?? 'Korean',
      translationPrompt: translation?.prompt ?? '',
    };
  }
}

interface TranslationConfig {
  provider: ProviderType;
  model: string;
  apiKey: string;
  baseUrl?: string;
  targetLang: string;
  translationPrompt: string;
}
