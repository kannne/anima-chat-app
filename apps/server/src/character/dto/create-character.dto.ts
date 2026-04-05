export class CreateCharacterDto {
  name!: string;
  nameEn?: string;
  avatar?: string;
  description?: string;
  firstMessage?: string;
  bindPersonaId?: string;
}
