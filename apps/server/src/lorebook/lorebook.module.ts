import { Module } from '@nestjs/common';
import { LorebookController } from './lorebook.controller.js';
import { LorebookService } from './lorebook.service.js';

@Module({
  controllers: [LorebookController],
  providers: [LorebookService],
})
export class LorebookModule {}
