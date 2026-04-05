export class CreateLoreEntryDto {
  activationKeys!: string[];
  contents!: string;
  alwaysActive?: boolean;
  priority?: number;
}
