import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  AiProvider,
  ChatMessage,
  GenerationConfig,
  GenerationResult,
} from './providers/provider.interface.js';
import { OpenAiProvider } from './providers/openai.provider.js';
import { GoogleProvider } from './providers/google.provider.js';
import type { ProviderType, CustomModelConfig } from '@anima/shared';

@Injectable()
export class AiService {
  private providers: Record<string, AiProvider> = {
    'openai-compatible': new OpenAiProvider(),
    google: new GoogleProvider(),
  };

  constructor(private prisma: PrismaService) {}

  async generate(
    provider: ProviderType,
    messages: ChatMessage[],
    config: GenerationConfig,
  ): Promise<GenerationResult> {
    // custom 프로바이더: Settings에서 모델 설정 조회 후 format에 맞는 프로바이더로 위임
    if (provider === 'custom') {
      return this.generateCustom(messages, config);
    }

    const p = this.providers[provider];
    if (!p) {
      throw new BadRequestException(`지원하지 않는 프로바이더: ${provider}`);
    }
    return p.generate(messages, config);
  }

  private async generateCustom(
    messages: ChatMessage[],
    config: GenerationConfig,
  ): Promise<GenerationResult> {
    const customModel = await this.findCustomModel(config.model);

    // format에 따라 기존 프로바이더 재사용
    const formatProvider = customModel.format === 'google'
      ? this.providers.google
      : this.providers['openai-compatible'];

    // 커스텀 모델 설정 + 호출자 config 병합 (호출자 config이 우선)
    const mergedConfig: GenerationConfig = {
      model: customModel.model,
      apiKey: customModel.apiKey,
      baseUrl: customModel.baseUrl,
      temperature: config.temperature ?? customModel.defaultParams?.temperature,
      maxTokens: config.maxTokens ?? customModel.defaultParams?.maxTokens,
      topP: config.topP ?? customModel.defaultParams?.topP,
      topK: config.topK ?? customModel.defaultParams?.topK,
    };

    return formatProvider.generate(messages, mergedConfig);
  }

  private async findCustomModel(modelIdOrName: string): Promise<CustomModelConfig> {
    const settings = await this.prisma.settings.findUnique({ where: { id: 'default' } });
    const config = (settings?.value as Record<string, any>) ?? {};
    const customModels = (config.customModels ?? []) as CustomModelConfig[];

    const found = customModels.find(
      (m) => m.id === modelIdOrName || m.name === modelIdOrName || m.model === modelIdOrName,
    );

    if (!found) {
      throw new BadRequestException(
        `커스텀 모델을 찾을 수 없습니다: ${modelIdOrName}. Settings의 customModels에 등록해주세요.`,
      );
    }

    return found;
  }
}
