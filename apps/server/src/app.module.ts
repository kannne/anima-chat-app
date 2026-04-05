import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { CharacterModule } from './character/character.module.js';
import { ChatModule } from './chat/chat.module.js';
import { MessageModule } from './message/message.module.js';
import { LorebookModule } from './lorebook/lorebook.module.js';
import { PromptTemplateModule } from './prompt-template/prompt-template.module.js';
import { SettingsModule } from './settings/settings.module.js';

@Module({
  imports: [
    PrismaModule,
    CharacterModule,
    ChatModule,
    MessageModule,
    LorebookModule,
    PromptTemplateModule,
    SettingsModule,
  ],
})
export class AppModule {}
