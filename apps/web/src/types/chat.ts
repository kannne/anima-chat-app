export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: Date
}

export interface ChatTurn {
  user: ChatMessage
  assistant: ChatMessage
}

/** 한 페이지에 표시될 콘텐츠 */
export interface PageContent {
  /** 유저 메시지 (첫 페이지에만) */
  userContent?: string
  /** 캐릭터 응답 문단들 */
  paragraphs: string[]
}

/** 페이지 영역의 가용 치수 */
export interface PageDims {
  height: number
  width: number
}
