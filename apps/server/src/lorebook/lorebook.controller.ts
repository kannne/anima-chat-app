import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { LorebookService } from './lorebook.service.js';
import { CreateLorebookDto } from './dto/create-lorebook.dto.js';
import { UpdateLorebookDto } from './dto/update-lorebook.dto.js';
import { CreateLoreEntryDto } from './dto/create-lore-entry.dto.js';
import { UpdateLoreEntryDto } from './dto/update-lore-entry.dto.js';

@Controller()
export class LorebookController {
  constructor(private service: LorebookService) {}

  // ── Lorebook: /api/characters/:characterId/lorebooks ──

  @Get('characters/:characterId/lorebooks')
  findAllByCharacter(@Param('characterId') characterId: string) {
    return this.service.findAllByCharacter(characterId);
  }

  @Post('characters/:characterId/lorebooks')
  create(@Param('characterId') characterId: string, @Body() dto: UpdateLorebookDto) {
    return this.service.create({ characterId, name: dto.name });
  }

  @Get('lorebooks/:id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch('lorebooks/:id')
  update(@Param('id') id: string, @Body() dto: UpdateLorebookDto) {
    return this.service.update(id, dto);
  }

  @Delete('lorebooks/:id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  // ── LoreEntry: /api/lorebooks/:lorebookId/entries ──

  @Post('lorebooks/:lorebookId/entries')
  createEntry(@Param('lorebookId') lorebookId: string, @Body() dto: CreateLoreEntryDto) {
    return this.service.createEntry(lorebookId, dto);
  }

  @Patch('lore-entries/:id')
  updateEntry(@Param('id') id: string, @Body() dto: UpdateLoreEntryDto) {
    return this.service.updateEntry(id, dto);
  }

  @Delete('lore-entries/:id')
  removeEntry(@Param('id') id: string) {
    return this.service.removeEntry(id);
  }
}
