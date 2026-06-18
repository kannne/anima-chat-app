export type MessageRole = 'user' | 'assistant' | 'system'

export interface Chat {
  id: string
  characterId: string
  title: string
  createdAt: Date
  updatedAt: Date
}

export interface Message {
  id: string
  chatId: string
  role: MessageRole
  content: string
  translatedContent?: string | null
  createdAt: Date
  updatedAt: Date
}

export interface CreateChatRequest {
  title?: string
}

export interface UpdateChatRequest {
  title?: string
}

export interface CreateMessageRequest {
  role: MessageRole
  content: string
}

export interface UpdateMessageRequest {
  content?: string
}
