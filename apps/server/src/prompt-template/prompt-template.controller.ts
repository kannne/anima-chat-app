import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { PromptTemplateService } from './prompt-template.service.js';
import { CreatePromptTemplateDto } from './dto/create-prompt-template.dto.js';
import { UpdatePromptTemplateDto } from './dto/update-prompt-template.dto.js';

@Controller('prompt-templates')
export class PromptTemplateController {
  constructor(private service: PromptTemplateService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreatePromptTemplateDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePromptTemplateDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
