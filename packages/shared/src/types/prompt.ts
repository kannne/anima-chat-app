export interface PromptTemplate {
  id: string
  name: string
  items: unknown
  config?: unknown
  isDefault: boolean
  createdAt: Date
  updatedAt: Date
}

export interface CreatePromptTemplateRequest {
  name: string
  items: unknown
  config?: unknown
  isDefault?: boolean
}

export interface UpdatePromptTemplateRequest {
  name?: string
  items?: unknown
  config?: unknown
  isDefault?: boolean
}
