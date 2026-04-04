export interface Character {
  id: string
  name: string
  description: string
  systemPrompt: string
  firstMessage: string
  avatar?: string
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

export interface CreateCharacterRequest {
  name: string
  description: string
  systemPrompt: string
  firstMessage: string
  avatar?: string
  tags?: string[]
}

export interface UpdateCharacterRequest {
  name?: string
  description?: string
  systemPrompt?: string
  firstMessage?: string
  avatar?: string
  tags?: string[]
}
