import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { CharacterService } from './character.service.js';
import { CharacterCardService } from './character-card.service.js';
import { CreateCharacterDto } from './dto/create-character.dto.js';
import { UpdateCharacterDto } from './dto/update-character.dto.js';

@Controller('characters')
export class CharacterController {
  constructor(
    private service: CharacterService,
    private cardService: CharacterCardService,
  ) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateCharacterDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCharacterDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  /** RisuAI JSON → Anima DB import */
  @Post('import')
  importCard(@Body() json: unknown) {
    return this.cardService.importFromJson(json);
  }

  /** Anima DB → RisuAI CharacterCardV3 JSON export */
  @Get(':id/export')
  exportCard(@Param('id') id: string) {
    return this.cardService.exportToJson(id);
  }
}
