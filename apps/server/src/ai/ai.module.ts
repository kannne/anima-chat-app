import { Global, Module } from '@nestjs/common';
import { AiService } from './ai.service.js';
import { TokenCounter } from './token/token-counter.js';
import { PromptBuilder } from './prompt/prompt-builder.js';

@Global()
@Module({
  providers: [AiService, TokenCounter, PromptBuilder],
  exports: [AiService, TokenCounter, PromptBuilder],
})
export class AiModule {}
