import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateMessageDto } from './dto/create-message.dto.js';
import type { UpdateMessageDto } from './dto/update-message.dto.js';

@Injectable()
export class MessageService {
  constructor(private prisma: PrismaService) {}

  findAllByChat(chatId: string) {
    return this.prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: 'asc' },
    });
  }

  create(chatId: string, dto: CreateMessageDto) {
    return this.prisma.message.create({
      data: { chatId, ...dto },
    });
  }

  async update(id: string, dto: UpdateMessageDto) {
    const message = await this.prisma.message.findUnique({ where: { id } });
    if (!message) throw new NotFoundException('메시지를 찾을 수 없습니다');
    return this.prisma.message.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    const message = await this.prisma.message.findUnique({ where: { id } });
    if (!message) throw new NotFoundException('메시지를 찾을 수 없습니다');
    return this.prisma.message.delete({ where: { id } });
  }
}
