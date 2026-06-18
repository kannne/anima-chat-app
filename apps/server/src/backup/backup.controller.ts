import { Controller, Get, Post, Body } from '@nestjs/common';
import { BackupService } from './backup.service.js';
import type { AnimaBackup } from './backup.service.js';

@Controller('backup')
export class BackupController {
  constructor(private service: BackupService) {}

  /** 전체 DB → JSON 스냅샷 다운로드 */
  @Get()
  export() {
    return this.service.export();
  }

  /** JSON 스냅샷 → DB 복원 (기존 데이터 교체) */
  @Post('restore')
  restore(@Body() backup: AnimaBackup) {
    return this.service.restore(backup);
  }
}
