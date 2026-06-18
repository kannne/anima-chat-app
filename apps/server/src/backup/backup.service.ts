import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/** 백업 JSON 최상위 구조 */
export interface AnimaBackup {
  version: 1;
  createdAt: string;
  characters: BackupCharacter[];
  promptTemplates: BackupPromptTemplate[];
  settings: Record<string, any> | null;
}

interface BackupCharacter {
  id: string;
  name: string;
  nameEn: string | null;
  avatar: string | null;
  description: string;
  firstMessage: string;
  bindPersonaId: string | null;
  createdAt: string;
  updatedAt: string;
  chats: BackupChat[];
  lorebooks: BackupLorebook[];
}

interface BackupChat {
  id: string;
  title: string;
  hypaV3Data: any;
  createdAt: string;
  updatedAt: string;
  messages: BackupMessage[];
}

interface BackupMessage {
  id: string;
  role: string;
  content: string;
  translatedContent: string | null;
  createdAt: string;
  updatedAt: string;
}

interface BackupLorebook {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  entries: BackupLoreEntry[];
}

interface BackupLoreEntry {
  id: string;
  activationKeys: string[];
  contents: string;
  alwaysActive: boolean;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

interface BackupPromptTemplate {
  id: string;
  name: string;
  items: any;
  config: any;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class BackupService {
  private readonly logger = new Logger(BackupService.name);

  constructor(private prisma: PrismaService) {}

  /** 전체 DB → JSON 스냅샷 */
  async export(): Promise<AnimaBackup> {
    const characters = await this.prisma.character.findMany({
      include: {
        chats: {
          include: {
            messages: { orderBy: { createdAt: 'asc' } },
          },
          orderBy: { updatedAt: 'desc' },
        },
        lorebooks: {
          include: {
            entries: { orderBy: { priority: 'asc' } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const promptTemplates = await this.prisma.promptTemplate.findMany({
      orderBy: { createdAt: 'asc' },
    });

    const settings = await this.prisma.settings.findUnique({ where: { id: 'default' } });

    return {
      version: 1,
      createdAt: new Date().toISOString(),
      characters: characters.map((c) => ({
        id: c.id,
        name: c.name,
        nameEn: c.nameEn,
        avatar: c.avatar,
        description: c.description,
        firstMessage: c.firstMessage,
        bindPersonaId: c.bindPersonaId,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
        chats: c.chats.map((ch) => ({
          id: ch.id,
          title: ch.title,
          hypaV3Data: ch.hypaV3Data,
          createdAt: ch.createdAt.toISOString(),
          updatedAt: ch.updatedAt.toISOString(),
          messages: ch.messages.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            translatedContent: m.translatedContent,
            createdAt: m.createdAt.toISOString(),
            updatedAt: m.updatedAt.toISOString(),
          })),
        })),
        lorebooks: c.lorebooks.map((lb) => ({
          id: lb.id,
          name: lb.name,
          createdAt: lb.createdAt.toISOString(),
          updatedAt: lb.updatedAt.toISOString(),
          entries: lb.entries.map((e) => ({
            id: e.id,
            activationKeys: e.activationKeys,
            contents: e.contents,
            alwaysActive: e.alwaysActive,
            priority: e.priority,
            createdAt: e.createdAt.toISOString(),
            updatedAt: e.updatedAt.toISOString(),
          })),
        })),
      })),
      promptTemplates: promptTemplates.map((pt) => ({
        id: pt.id,
        name: pt.name,
        items: pt.items,
        config: pt.config,
        isDefault: pt.isDefault,
        createdAt: pt.createdAt.toISOString(),
        updatedAt: pt.updatedAt.toISOString(),
      })),
      settings: settings?.value as Record<string, any> ?? null,
    };
  }

  /**
   * JSON 스냅샷 → DB 복원
   * 기존 데이터를 전부 삭제하고 백업 데이터로 교체
   */
  async restore(backup: AnimaBackup): Promise<{ characters: number; chats: number; messages: number }> {
    if (backup.version !== 1) {
      throw new Error(`지원하지 않는 백업 버전: ${backup.version}`);
    }

    let totalChats = 0;
    let totalMessages = 0;

    await this.prisma.$transaction(async (tx) => {
      // 기존 데이터 삭제 (Cascade로 연관 데이터 자동 삭제)
      await tx.message.deleteMany();
      await tx.loreEntry.deleteMany();
      await tx.lorebook.deleteMany();
      await tx.chat.deleteMany();
      await tx.character.deleteMany();
      await tx.promptTemplate.deleteMany();

      // 캐릭터 복원
      for (const c of backup.characters) {
        await tx.character.create({
          data: {
            id: c.id,
            name: c.name,
            nameEn: c.nameEn,
            avatar: c.avatar,
            description: c.description,
            firstMessage: c.firstMessage,
            bindPersonaId: c.bindPersonaId,
            createdAt: new Date(c.createdAt),
            updatedAt: new Date(c.updatedAt),
          },
        });

        // 채팅 복원
        for (const ch of c.chats) {
          await tx.chat.create({
            data: {
              id: ch.id,
              characterId: c.id,
              title: ch.title,
              hypaV3Data: ch.hypaV3Data ?? undefined,
              createdAt: new Date(ch.createdAt),
              updatedAt: new Date(ch.updatedAt),
            },
          });

          // 메시지 일괄 복원
          if (ch.messages.length > 0) {
            await tx.message.createMany({
              data: ch.messages.map((m) => ({
                id: m.id,
                chatId: ch.id,
                role: m.role,
                content: m.content,
                translatedContent: m.translatedContent,
                createdAt: new Date(m.createdAt),
                updatedAt: new Date(m.updatedAt),
              })),
            });
            totalMessages += ch.messages.length;
          }

          totalChats++;
        }

        // 로어북 복원
        for (const lb of c.lorebooks) {
          await tx.lorebook.create({
            data: {
              id: lb.id,
              characterId: c.id,
              name: lb.name,
              createdAt: new Date(lb.createdAt),
              updatedAt: new Date(lb.updatedAt),
            },
          });

          if (lb.entries.length > 0) {
            await tx.loreEntry.createMany({
              data: lb.entries.map((e) => ({
                id: e.id,
                lorebookId: lb.id,
                activationKeys: e.activationKeys,
                contents: e.contents,
                alwaysActive: e.alwaysActive,
                priority: e.priority,
                createdAt: new Date(e.createdAt),
                updatedAt: new Date(e.updatedAt),
              })),
            });
          }
        }
      }

      // 프롬프트 템플릿 복원
      for (const pt of backup.promptTemplates) {
        await tx.promptTemplate.create({
          data: {
            id: pt.id,
            name: pt.name,
            items: pt.items,
            config: pt.config ?? undefined,
            isDefault: pt.isDefault,
            createdAt: new Date(pt.createdAt),
            updatedAt: new Date(pt.updatedAt),
          },
        });
      }

      // 설정 복원
      if (backup.settings) {
        await tx.settings.upsert({
          where: { id: 'default' },
          update: { value: backup.settings },
          create: { id: 'default', value: backup.settings },
        });
      }
    });

    this.logger.log(
      `백업 복원 완료 — 캐릭터: ${backup.characters.length}, 채팅: ${totalChats}, 메시지: ${totalMessages}`,
    );

    return {
      characters: backup.characters.length,
      chats: totalChats,
      messages: totalMessages,
    };
  }
}
