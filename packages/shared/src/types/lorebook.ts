export interface LoreEntry {
  id: string
  lorebookId: string
  activationKeys: string[]
  contents: string
  alwaysActive: boolean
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

export interface CreateLorebookRequest {
  name?: string
}

export interface UpdateLorebookRequest {
  name?: string
}

export interface CreateLoreEntryRequest {
  activationKeys: string[]
  contents: string
  alwaysActive?: boolean
  priority?: number
}

export interface UpdateLoreEntryRequest {
  activationKeys?: string[]
  contents?: string
  alwaysActive?: boolean
  priority?: number
}
