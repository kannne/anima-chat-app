export interface LoreEntry {
  id: string
  lorebookId: string
  keys: string[]
  content: string
  enabled: boolean
  priority: number
  createdAt: Date
  updatedAt: Date
}

export interface Lorebook {
  id: string
  characterId: string
  name: string
  entries: LoreEntry[]
  createdAt: Date
  updatedAt: Date
}

export interface CreateLoreEntryRequest {
  keys: string[]
  content: string
  enabled?: boolean
  priority?: number
}

export interface UpdateLoreEntryRequest {
  keys?: string[]
  content?: string
  enabled?: boolean
  priority?: number
}
