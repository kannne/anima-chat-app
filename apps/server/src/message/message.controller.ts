import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { MessageService } from './message.service.js';
import { TranslationService } from '../translation/translation.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';

@Controller()
export class MessageController {
  constructor(
    private service: MessageService,
    private translation: TranslationService,
  ) {}

  @Get('chats/:chatId/messages')
  findAllByChat(@Param('chatId') chatId: string) {
    return this.service.findAllByChat(chatId);
  }

  @Post('chats/:chatId/messages')
  create(@Param('chatId') chatId: string, @Body() dto: CreateMessageDto) {
    return this.service.create(chatId, dto);
  }

  @Patch('messages/:id')
  update(@Param('id') id: string, @Body() dto: UpdateMessageDto) {
    return this.service.update(id, dto);
  }

  @Delete('messages/:id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  /** 개별 메시지 번역 (보조모델) */
  @Post('messages/:id/translate')
  translate(@Param('id') id: string) {
    return this.translation.translateMessage(id);
  }
}
