export interface Character {
  id: string
  name: string
  nameEn?: string | null
  avatar?: string | null
  description: string
  firstMessage: string
  bindPersonaId?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface CreateCharacterRequest {
  name: string
  nameEn?: string
  avatar?: string
  description?: string
  firstMessage?: string
  bindPersonaId?: string
}

export interface UpdateCharacterRequest {
  name?: string
  nameEn?: string | null
  avatar?: string | null
  description?: string
  firstMessage?: string
  bindPersonaId?: string | null
}
