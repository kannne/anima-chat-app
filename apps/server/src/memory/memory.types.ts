import type { HypaV3Data, HypaV3Settings, ProviderType } from '@anima/shared';

/** 런타임 요약 (chatMemos를 Set으로 유지) */
export interface Summary {
  text: string;
  chatMemos: Set<string>;
  isImportant: boolean;
  categoryId?: string;
  tags?: string[];
}

/** 런타임 HypaV3 데이터 */
export interface HypaV3DataRuntime {
  summaries: Summary[];
  categories?: { id: string; name: string }[];
  metrics?: HypaV3Data['metrics'];
}

/** MemoryService.process() 입력 */
export interface MemoryProcessInput {
  chatId: string;
  messages: Array<{ id: string; role: string; content: string }>;
  currentTokens: number;
  maxContextTokens: number;
  maxResponse: number;
  hypaV3Data: HypaV3Data | null;
  settings: HypaV3Settings;
  providerConfig: {
    provider: ProviderType;
    model: string;
    apiKey: string;
    baseUrl?: string;
  };
  subModelConfig: {
    provider: ProviderType;
    model: string;
    apiKey: string;
    baseUrl?: string;
  };
  voyageApiKey: string;
}

/** MemoryService.process() 출력 */
export interface MemoryProcessResult {
  memoryPrompt: string;
  currentTokens: number;
  chatStartIndex: number;
  hypaV3Data: HypaV3Data;
  error?: string;
}
