export type ProviderType =
  | 'openai-compatible'
  | 'google'
  | 'custom'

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
