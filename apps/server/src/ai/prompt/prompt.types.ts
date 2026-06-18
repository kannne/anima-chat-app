/** RisuAI botPreset JSON과 호환되는 프롬프트 아이템 타입 */

export interface PromptItemPlain {
  type: 'plain' | 'jailbreak' | 'cot';
  type2: 'normal' | 'globalNote' | 'main';
  text: string;
  role: 'user' | 'bot' | 'system';
}

export interface PromptItemTyped {
  type: 'persona' | 'description' | 'lorebook' | 'postEverything' | 'memory';
  innerFormat?: string;
}

export interface PromptItemChat {
  type: 'chat';
  rangeStart: number;
  rangeEnd: number | 'end';
}

export interface PromptItemAuthorNote {
  type: 'authornote';
  innerFormat?: string;
  defaultText?: string;
}

export type PromptItem =
  | PromptItemPlain
  | PromptItemTyped
  | PromptItemChat
  | PromptItemAuthorNote;

/** 프롬프트 조립 시 필요한 컨텍스트 */
export interface PromptContext {
  characterName: string;
  characterDescription: string;
  userName: string;
  userDescription: string;
  chatHistory: { role: 'user' | 'assistant'; content: string }[];
  lorebookEntries: string[];
  memory: string;
  authorNote: string;
}
