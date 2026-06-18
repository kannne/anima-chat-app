import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { ChatGenerateService } from './chat-generate.service.js';
import { UpdateChatDto } from './dto/update-chat.dto.js';
import { GenerateMessageDto } from './dto/generate-message.dto.js';

@Controller()
export class ChatController {
  constructor(
    private service: ChatService,
    private generateService: ChatGenerateService,
  ) {}

  @Get('characters/:characterId/chats')
  findAllByCharacter(@Param('characterId') characterId: string) {
    return this.service.findAllByCharacter(characterId);
  }

  @Post('characters/:characterId/chats')
  create(@Param('characterId') characterId: string, @Body() dto: UpdateChatDto) {
    return this.service.create({ characterId, title: dto.title });
  }

  @Get('chats/:id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch('chats/:id')
  update(@Param('id') id: string, @Body() dto: UpdateChatDto) {
    return this.service.update(id, dto);
  }

  @Delete('chats/:id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  /** 유저 메시지 전송 → AI 응답 생성 */
  @Post('chats/:chatId/generate')
  generate(@Param('chatId') chatId: string, @Body() dto: GenerateMessageDto) {
    return this.generateService.generate(chatId, dto.content);
  }

  /** 리롤 — 마지막 응답을 새로 생성 (DB 저장 안 함, 프론트에서 swipe 관리) */
  @Post('chats/:chatId/regenerate')
  regenerate(@Param('chatId') chatId: string) {
    return this.generateService.regenerate(chatId);
  }
}
