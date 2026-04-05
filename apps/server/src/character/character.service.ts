import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateCharacterDto } from './dto/create-character.dto.js';
import type { UpdateCharacterDto } from './dto/update-character.dto.js';

@Injectable()
export class CharacterService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.character.findMany({
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const character = await this.prisma.character.findUnique({ where: { id } });
    if (!character) throw new NotFoundException('캐릭터를 찾을 수 없습니다');
    return character;
  }

  create(dto: CreateCharacterDto) {
    return this.prisma.character.create({ data: dto });
  }

  async update(id: string, dto: UpdateCharacterDto) {
    await this.findOne(id);
    return this.prisma.character.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.character.delete({ where: { id } });
  }
}
