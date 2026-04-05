import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { UpdateChatDto } from './dto/update-chat.dto.js';

@Controller()
export class ChatController {
  constructor(private service: ChatService) {}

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
}
