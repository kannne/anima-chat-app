import { Module } from '@nestjs/common';
import { MemoryModule } from '../memory/memory.module.js';
import { TranslationModule } from '../translation/translation.module.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { ChatGenerateService } from './chat-generate.service.js';

@Module({
  imports: [MemoryModule, TranslationModule],
  controllers: [ChatController],
  providers: [ChatService, ChatGenerateService],
})
export class ChatModule {}
