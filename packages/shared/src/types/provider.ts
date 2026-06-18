export type ProviderType =
  | 'openai-compatible'
  | 'google'
  | 'custom'

export type ApiFormat = 'openai' | 'google'
export type TokenizerType = 'tiktoken' | 'gemma'

export interface ProviderConfig {
  type: ProviderType
  apiKey: string
  baseUrl?: string
  model: string
}

export interface ModelInfo {
  id: string
  name: string
  provider: ProviderType
  maxContext: number
  maxOutput: number
}

/** Settings JSON의 customModels 배열에 저장되는 커스텀 모델 설정 */
export interface CustomModelConfig {
  id: string
  name: string
  model: string
  baseUrl: string
  apiKey: string
  format: ApiFormat
  tokenizer: TokenizerType
  maxContext?: number
  maxOutput?: number
  defaultParams?: {
    temperature?: number
    maxTokens?: number
    topP?: number
    topK?: number
    [key: string]: unknown
  }
}
