import { Module } from '@nestjs/common';
import { TranslationModule } from '../translation/translation.module.js';
import { MessageController } from './message.controller.js';
import { MessageService } from './message.service.js';

@Module({
  imports: [TranslationModule],
  controllers: [MessageController],
  providers: [MessageService],
})
export class MessageModule {}
