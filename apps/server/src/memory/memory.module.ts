import { Module } from '@nestjs/common';
import { EmbeddingModule } from '../embedding/embedding.module.js';
import { MemoryService } from './memory.service.js';

@Module({
  imports: [EmbeddingModule],
  providers: [MemoryService],
  exports: [MemoryService],
})
export class MemoryModule {}
