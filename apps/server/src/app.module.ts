import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';
import { AiModule } from './ai/ai.module.js';
import { CharacterModule } from './character/character.module.js';
import { ChatModule } from './chat/chat.module.js';
import { MessageModule } from './message/message.module.js';
import { LorebookModule } from './lorebook/lorebook.module.js';
import { PromptTemplateModule } from './prompt-template/prompt-template.module.js';
import { SettingsModule } from './settings/settings.module.js';
import { BackupModule } from './backup/backup.module.js';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    AiModule,
    CharacterModule,
    ChatModule,
    MessageModule,
    LorebookModule,
    PromptTemplateModule,
    SettingsModule,
    BackupModule,
  ],
})
export class AppModule {}
