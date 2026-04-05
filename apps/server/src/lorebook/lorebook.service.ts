import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateLorebookDto } from './dto/create-lorebook.dto.js';
import type { UpdateLorebookDto } from './dto/update-lorebook.dto.js';
import type { CreateLoreEntryDto } from './dto/create-lore-entry.dto.js';
import type { UpdateLoreEntryDto } from './dto/update-lore-entry.dto.js';

@Injectable()
export class LorebookService {
  constructor(private prisma: PrismaService) {}

  // ── Lorebook ──

  findAllByCharacter(characterId: string) {
    return this.prisma.lorebook.findMany({
      where: { characterId },
      include: { entries: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const lorebook = await this.prisma.lorebook.findUnique({
      where: { id },
      include: { entries: { orderBy: { priority: 'desc' } } },
    });
    if (!lorebook) throw new NotFoundException('로어북을 찾을 수 없습니다');
    return lorebook;
  }

  create(dto: CreateLorebookDto) {
    return this.prisma.lorebook.create({ data: dto });
  }

  async update(id: string, dto: UpdateLorebookDto) {
    await this.findOne(id);
    return this.prisma.lorebook.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.lorebook.delete({ where: { id } });
  }

  // ── LoreEntry ──

  createEntry(lorebookId: string, dto: CreateLoreEntryDto) {
    return this.prisma.loreEntry.create({
      data: { lorebookId, ...dto },
    });
  }

  async updateEntry(id: string, dto: UpdateLoreEntryDto) {
    const entry = await this.prisma.loreEntry.findUnique({ where: { id } });
    if (!entry) throw new NotFoundException('로어 엔트리를 찾을 수 없습니다');
    return this.prisma.loreEntry.update({ where: { id }, data: dto });
  }

  async removeEntry(id: string) {
    const entry = await this.prisma.loreEntry.findUnique({ where: { id } });
    if (!entry) throw new NotFoundException('로어 엔트리를 찾을 수 없습니다');
    return this.prisma.loreEntry.delete({ where: { id } });
  }
}
