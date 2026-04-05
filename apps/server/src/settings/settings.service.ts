import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '@prisma/client';
import type { UpdateSettingsDto } from './dto/update-settings.dto.js';

const SETTINGS_ID = 'default';

@Injectable()
export class SettingsService {
  constructor(private prisma: PrismaService) {}

  async get() {
    const settings = await this.prisma.settings.findUnique({
      where: { id: SETTINGS_ID },
    });
    return settings?.value ?? {};
  }

  put(dto: UpdateSettingsDto) {
    return this.prisma.settings.upsert({
      where: { id: SETTINGS_ID },
      update: { value: dto.value as Prisma.InputJsonValue },
      create: { id: SETTINGS_ID, value: dto.value as Prisma.InputJsonValue },
    });
  }
}
