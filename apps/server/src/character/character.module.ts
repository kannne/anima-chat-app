import { Module } from '@nestjs/common';
import { CharacterController } from './character.controller.js';
import { CharacterService } from './character.service.js';
import { CharacterCardService } from './character-card.service.js';

@Module({
  controllers: [CharacterController],
  providers: [CharacterService, CharacterCardService],
})
export class CharacterModule {}
