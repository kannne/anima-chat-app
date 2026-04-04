export type MessageRole = 'user' | 'assistant' | 'system'

export interface Message {
  id: string
  chatId: string
  role: MessageRole
  content: string
  createdAt: Date
}

export interface Chat {
  id: string
  characterId: string
  title: string
  createdAt: Date
  updatedAt: Date
}

export interface SendMessageRequest {
  chatId: string
  content: string
}

export interface StreamChunk {
  type: 'text' | 'done' | 'error'
  content: string
}
