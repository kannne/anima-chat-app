import { Controller, Get, Put, Body } from '@nestjs/common';
import { SettingsService } from './settings.service.js';
import { UpdateSettingsDto } from './dto/update-settings.dto.js';

@Controller('settings')
export class SettingsController {
  constructor(private service: SettingsService) {}

  @Get()
  get() {
    return this.service.get();
  }

  @Put()
  put(@Body() dto: UpdateSettingsDto) {
    return this.service.put(dto);
  }
}
