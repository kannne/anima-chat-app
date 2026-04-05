import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateChatDto } from './dto/create-chat.dto.js';
import type { UpdateChatDto } from './dto/update-chat.dto.js';

@Injectable()
export class ChatService {
  constructor(private prisma: PrismaService) {}

  findAllByCharacter(characterId: string) {
    return this.prisma.chat.findMany({
      where: { characterId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const chat = await this.prisma.chat.findUnique({ where: { id } });
    if (!chat) throw new NotFoundException('채팅을 찾을 수 없습니다');
    return chat;
  }

  create(dto: CreateChatDto) {
    return this.prisma.chat.create({ data: dto });
  }

  async update(id: string, dto: UpdateChatDto) {
    await this.findOne(id);
    return this.prisma.chat.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.chat.delete({ where: { id } });
  }
}
