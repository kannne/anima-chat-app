/** HypaV3Memory 직렬화된 요약 */
export interface SerializableSummary {
  text: string;
  chatMemos: string[];
  isImportant: boolean;
  categoryId?: string;
  tags?: string[];
}

/** Chat.hypaV3Data JSON 구조 */
export interface HypaV3Data {
  summaries: SerializableSummary[];
  categories?: { id: string; name: string }[];
  metrics?: {
    lastImportantSummaries: number[];
    lastRecentSummaries: number[];
    lastSimilarSummaries: number[];
    lastRandomSummaries: number[];
  };
}

/** Settings JSON 내 HypaV3 설정 */
export interface HypaV3Settings {
  summarizationPrompt: string;
  reSummarizationPrompt: string;
  memoryTokensRatio: number;
  extraSummarizationRatio: number;
  maxChatsPerSummary: number;
  recentMemoryRatio: number;
  similarMemoryRatio: number;
  preserveOrphanedMemory: boolean;
  doNotSummarizeUserMessage: boolean;
}

/** HypaV3Settings 기본값 */
export const DEFAULT_HYPA_V3_SETTINGS: HypaV3Settings = {
  summarizationPrompt: '',
  reSummarizationPrompt: '',
  memoryTokensRatio: 0.2,
  extraSummarizationRatio: 0,
  maxChatsPerSummary: 6,
  recentMemoryRatio: 0.4,
  similarMemoryRatio: 0.4,
  preserveOrphanedMemory: false,
  doNotSummarizeUserMessage: false,
};
