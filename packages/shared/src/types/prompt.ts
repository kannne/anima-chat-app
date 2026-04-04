export type PromptRole = 'system' | 'user' | 'assistant'

export interface PromptItem {
  id: string
  role: PromptRole
  content: string
  enabled: boolean
}

export interface PromptTemplate {
  id: string
  name: string
  items: PromptItem[]
  isDefault: boolean
  createdAt: Date
  updatedAt: Date
}

export interface CreatePromptTemplateRequest {
  name: string
  items: Omit<PromptItem, 'id'>[]
}

export interface UpdatePromptTemplateRequest {
  name?: string
  items?: Omit<PromptItem, 'id'>[]
}
