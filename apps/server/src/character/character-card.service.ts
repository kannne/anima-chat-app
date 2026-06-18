import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * RisuAI CharacterCardV3 JSON import/export 서비스
 * 불필요한 RisuAI 전용 필드(emotion, scripts, SD, TTS 등)는 무시
 */

// ── RisuAI CharacterCardV3 타입 ──

export interface CharacterCardV3 {
  spec: 'chara_card_v3';
  spec_version: string;
  data: CharacterCardData;
}

interface CharacterCardData {
  name: string;
  description: string;
  personality?: string;
  scenario?: string;
  first_mes: string;
  mes_example?: string;
  creator_notes?: string;
  system_prompt?: string;
  post_history_instructions?: string;
  alternate_greetings?: string[];
  tags?: string[];
  creator?: string;
  character_version?: string;
  character_book?: CharacterBook;
  assets?: CharacterAsset[];
  extensions?: Record<string, any>;
}

interface CharacterBook {
  entries: CharacterBookEntry[];
  scan_depth?: number;
  token_budget?: number;
  recursive_scanning?: boolean;
  extensions?: Record<string, any>;
}

interface CharacterBookEntry {
  keys: string[];
  content: string;
  enabled: boolean;
  constant?: boolean;
  insertion_order?: number;
  name?: string;
  comment?: string;
  case_sensitive?: boolean;
  secondary_keys?: string[];
}

interface CharacterAsset {
  type: string;
  uri: string;
  name: string;
  ext: string;
}

@Injectable()
export class CharacterCardService {
  constructor(private prisma: PrismaService) {}

  /**
   * RisuAI CharacterCardV3 JSON → Anima DB (캐릭터 + 로어북)
   */
  async importFromJson(json: unknown): Promise<{ characterId: string; lorebookCount: number }> {
    const card = this.parseCard(json);

    // assets에서 아바타(icon) 추출
    const avatar = this.extractAvatar(card.assets);

    // 캐릭터 생성
    const character = await this.prisma.character.create({
      data: {
        name: card.name,
        description: this.buildDescription(card),
        firstMessage: card.first_mes || '',
        ...(avatar && { avatar }),
      },
    });

    // 로어북 import
    let lorebookCount = 0;
    if (card.character_book?.entries?.length) {
      const enabledEntries = card.character_book.entries.filter((e) => e.enabled !== false);

      if (enabledEntries.length > 0) {
        const lorebook = await this.prisma.lorebook.create({
          data: {
            characterId: character.id,
            name: 'Imported',
          },
        });

        await this.prisma.loreEntry.createMany({
          data: enabledEntries.map((entry, i) => ({
            lorebookId: lorebook.id,
            activationKeys: entry.keys.filter((k) => k.trim().length > 0),
            contents: entry.content,
            alwaysActive: entry.constant ?? false,
            priority: entry.insertion_order ?? i,
          })),
        });

        lorebookCount = enabledEntries.length;
      }
    }

    return { characterId: character.id, lorebookCount };
  }

  /**
   * Anima DB → RisuAI CharacterCardV3 호환 JSON
   */
  async exportToJson(characterId: string): Promise<CharacterCardV3> {
    const character = await this.prisma.character.findUnique({
      where: { id: characterId },
      include: {
        lorebooks: {
          include: { entries: true },
        },
      },
    });

    if (!character) throw new NotFoundException('캐릭터를 찾을 수 없습니다');

    // 로어북 엔트리 변환
    const allEntries = character.lorebooks.flatMap((lb) =>
      lb.entries.map((entry) => ({
        keys: entry.activationKeys,
        content: entry.contents,
        enabled: true,
        constant: entry.alwaysActive,
        insertion_order: entry.priority,
        name: '',
        comment: '',
        selective: false,
        secondary_keys: [] as string[],
        case_sensitive: false,
        use_regex: false,
        extensions: {},
      })),
    );

    // assets 구성 (아바타가 있으면 icon으로)
    const assets: CharacterAsset[] = [];
    if (character.avatar) {
      assets.push({
        type: 'icon',
        uri: character.avatar,
        name: 'main',
        ext: this.guessExtFromDataUri(character.avatar),
      });
    }

    return {
      spec: 'chara_card_v3',
      spec_version: '3.0',
      data: {
        name: character.name,
        description: character.description,
        personality: '',
        scenario: '',
        first_mes: character.firstMessage,
        mes_example: '',
        creator_notes: '',
        system_prompt: '',
        post_history_instructions: '',
        alternate_greetings: [],
        tags: [],
        creator: '',
        character_version: '',
        character_book: allEntries.length > 0
          ? {
              entries: allEntries,
              scan_depth: 2,
              token_budget: 2048,
              recursive_scanning: false,
              extensions: {},
            }
          : undefined,
        assets: assets.length > 0 ? assets : undefined,
        extensions: {},
      },
    };
  }

  /**
   * CharacterCardV3만 지원 — spec 필드 검증
   */
  private parseCard(json: unknown): CharacterCardData {
    if (!json || typeof json !== 'object') {
      throw new BadRequestException('유효하지 않은 JSON 형식입니다');
    }

    const obj = json as Record<string, any>;

    if (obj.spec !== 'chara_card_v3' || !obj.data) {
      throw new BadRequestException(
        'CharacterCardV3 형식만 지원합니다. RisuAI에서 JSON export 후 다시 시도해주세요.',
      );
    }

    const data = obj.data;
    if (!data.name || typeof data.name !== 'string') {
      throw new BadRequestException('캐릭터 이름이 없습니다');
    }

    return {
      name: data.name,
      description: data.description ?? '',
      personality: data.personality ?? '',
      scenario: data.scenario ?? '',
      first_mes: data.first_mes ?? '',
      character_book: data.character_book ?? undefined,
      assets: Array.isArray(data.assets) ? data.assets : undefined,
    };
  }

  /**
   * assets 배열에서 아바타(icon) data URI 추출
   * icon 타입 우선, 없으면 ccdefault: 가 아닌 첫 번째 이미지성 asset
   */
  private extractAvatar(assets?: CharacterAsset[]): string | undefined {
    if (!assets?.length) return undefined;

    // icon 타입 우선
    const icon = assets.find(
      (a) => a.type === 'icon' && a.uri && !a.uri.startsWith('ccdefault:'),
    );
    if (icon) return icon.uri;

    return undefined;
  }

  /**
   * description + personality + scenario → 하나로 통합
   */
  private buildDescription(card: CharacterCardData): string {
    const parts: string[] = [];

    if (card.description?.trim()) parts.push(card.description.trim());
    if (card.personality?.trim()) parts.push(`Personality: ${card.personality.trim()}`);
    if (card.scenario?.trim()) parts.push(`Scenario: ${card.scenario.trim()}`);

    return parts.join('\n\n');
  }

  /** data URI에서 확장자 추측 */
  private guessExtFromDataUri(uri: string): string {
    if (uri.startsWith('data:image/png')) return 'png';
    if (uri.startsWith('data:image/jpeg') || uri.startsWith('data:image/jpg')) return 'jpg';
    if (uri.startsWith('data:image/webp')) return 'webp';
    return 'png';
  }
}
