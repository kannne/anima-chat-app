import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '@prisma/client';
import type { CreatePromptTemplateDto } from './dto/create-prompt-template.dto.js';
import type { UpdatePromptTemplateDto } from './dto/update-prompt-template.dto.js';

@Injectable()
export class PromptTemplateService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.promptTemplate.findMany({
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const template = await this.prisma.promptTemplate.findUnique({ where: { id } });
    if (!template) throw new NotFoundException('프롬프트 템플릿을 찾을 수 없습니다');
    return template;
  }

  create(dto: CreatePromptTemplateDto) {
    return this.prisma.promptTemplate.create({
      data: dto as Prisma.PromptTemplateCreateInput,
    });
  }

  async update(id: string, dto: UpdatePromptTemplateDto) {
    await this.findOne(id);
    return this.prisma.promptTemplate.update({
      where: { id },
      data: dto as Prisma.PromptTemplateUpdateInput,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.promptTemplate.delete({ where: { id } });
  }
}
