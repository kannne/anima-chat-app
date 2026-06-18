"use client"

import { useState, useCallback, useRef, useEffect, useLayoutEffect } from "react"
import type { Chat, Message } from "@anima/shared"
import type { ChatMessage, ChatTurn, PageContent, PageDims } from "@/types/chat"
import { splitFallback, splitDynamic, NAV_WIDTH, GUTTER_WIDTH, PAGE_PADDING } from "@/lib/pagination"
import { api } from "@/lib/api"

/** API Message → 프론트 ChatMessage 변환 */
function toFrontMessage(msg: Message): ChatMessage {
  return {
    id: msg.id,
    role: msg.role as "user" | "assistant",
    content: msg.content,
    createdAt: new Date(msg.createdAt),
  }
}

/** Message 배열 → ChatTurn 배열 (user+assistant 쌍) */
function messagesToTurns(messages: Message[]): ChatTurn[] {
  const turns: ChatTurn[] = []
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i]
    if (msg.role === "user") {
      const next = messages[i + 1]
      if (next && next.role === "assistant") {
        turns.push({
          user: toFrontMessage(msg),
          assistant: toFrontMessage(next),
        })
        i++
      }
    }
  }
  return turns
}

export function useChat(characterId: string | null) {
  const [chatId, setChatId] = useState<string | null>(null)
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0)
  const [currentPageInTurn, setCurrentPageInTurn] = useState(0)
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [pages, setPages] = useState<PageContent[]>([])
  const [layoutVersion, setLayoutVersion] = useState(0)

  // ── Swipe(리롤) 상태 ──
  const [swipeCandidates, setSwipeCandidates] = useState<string[]>([])
  const [swipeIndex, setSwipeIndex] = useState(0)

  const readingAreaRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement | null>(null)
  const pageDimsRef = useRef<PageDims | null>(null)

  const totalTurns = turns.length
  const currentTurn = turns[currentTurnIndex] ?? null
  const totalPages = pages.length

  const spreadStart = Math.floor(currentPageInTurn / 2) * 2
  const leftPage = pages[spreadStart] ?? null
  const rightPage = pages[spreadStart + 1] ?? null

  const canGoBack = spreadStart > 0 || currentTurnIndex > 0
  const canGoForward = spreadStart + 2 < totalPages || currentTurnIndex < totalTurns - 1

  // ── 데이터 로드 ──

  // 캐릭터 변경 → 최신 채팅 로드
  useEffect(() => {
    if (!characterId) {
      setChatId(null)
      setTurns([])
      return
    }
    api.get<Chat[]>(`/characters/${characterId}/chats`).then((chats) => {
      if (chats.length > 0) {
        setChatId(chats[0].id)
      } else {
        setChatId(null)
        setTurns([])
      }
    })
  }, [characterId])

  // 채팅 변경 → 메시지 로드
  useEffect(() => {
    if (!chatId) {
      setTurns([])
      return
    }
    api.get<Message[]>(`/chats/${chatId}/messages`).then((messages) => {
      const newTurns = messagesToTurns(messages)
      setTurns(newTurns)
      setCurrentTurnIndex(Math.max(0, newTurns.length - 1))
      setCurrentPageInTurn(0)
    })
  }, [chatId])

  // ── 페이지 분할 (기존 로직 유지) ──

  const computePages = useCallback((turn: ChatTurn): PageContent[] => {
    const mc = measureRef.current
    const dims = pageDimsRef.current
    if (mc && dims) return splitDynamic(turn, dims, mc)
    return splitFallback(turn)
  }, [])

  useLayoutEffect(() => {
    if (!measureRef.current) {
      const el = document.createElement("div")
      el.style.cssText =
        "position:fixed;top:-9999px;left:-9999px;visibility:hidden;pointer-events:none;"
      el.className = "anima-page"
      document.body.appendChild(el)
      measureRef.current = el
    }

    const area = readingAreaRef.current
    const mc = measureRef.current
    if (!currentTurn || !area) {
      setPages(currentTurn ? splitFallback(currentTurn) : [])
      return
    }

    const w = area.clientWidth
    const h = area.clientHeight
    const pageWidth = (w - NAV_WIDTH * 2 - GUTTER_WIDTH) / 2
    const contentWidth = pageWidth - PAGE_PADDING * 2
    const dims: PageDims = { height: h, width: contentWidth }
    pageDimsRef.current = dims

    if (contentWidth <= 0 || h <= 0) {
      setPages(splitFallback(currentTurn))
      return
    }

    setPages(splitDynamic(currentTurn, dims, mc))
  }, [currentTurn, layoutVersion])

  useEffect(() => {
    return () => {
      if (measureRef.current) {
        document.body.removeChild(measureRef.current)
        measureRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    const area = readingAreaRef.current
    if (!area) return
    const observer = new ResizeObserver(() => setLayoutVersion((v) => v + 1))
    observer.observe(area)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    document.fonts.ready.then(() => setLayoutVersion((v) => v + 1))
  }, [])

  useEffect(() => {
    if (pages.length > 0 && spreadStart >= pages.length) {
      setCurrentPageInTurn(Math.floor((pages.length - 1) / 2) * 2)
    }
  }, [pages.length, spreadStart])

  // ── 네비게이션 (기존 로직 유지) ──

  const goBack = useCallback(() => {
    if (spreadStart > 0) {
      setCurrentPageInTurn((p) => Math.max(0, p - 2))
    } else if (currentTurnIndex > 0) {
      const prevTurn = turns[currentTurnIndex - 1]
      if (prevTurn) {
        const prevPages = computePages(prevTurn)
        const lastSpread = Math.floor((prevPages.length - 1) / 2) * 2
        setCurrentTurnIndex((i) => i - 1)
        setCurrentPageInTurn(lastSpread)
      }
    }
  }, [spreadStart, currentTurnIndex, turns, computePages])

  const goForward = useCallback(() => {
    if (spreadStart + 2 < totalPages) {
      setCurrentPageInTurn((p) => p + 2)
    } else if (currentTurnIndex < totalTurns - 1) {
      setCurrentTurnIndex((i) => i + 1)
      setCurrentPageInTurn(0)
    }
  }, [spreadStart, totalPages, currentTurnIndex, totalTurns])

  const goToTurn = useCallback((index: number) => {
    setCurrentTurnIndex(index)
    setCurrentPageInTurn(0)
  }, [])

  const goToLatest = useCallback(() => {
    const lastIndex = totalTurns - 1
    setCurrentTurnIndex(lastIndex)
    const lastTurn = turns[lastIndex]
    if (lastTurn) {
      const lastPages = computePages(lastTurn)
      const lastSpread = Math.floor((lastPages.length - 1) / 2) * 2
      setCurrentPageInTurn(lastSpread)
    }
  }, [totalTurns, turns, computePages])

  // ── Swipe(리롤) ──

  /** 마지막 turn의 assistant content를 교체하는 헬퍼 */
  const replaceLastAssistantContent = useCallback((content: string) => {
    setTurns(prev => {
      const updated = [...prev]
      const last = { ...updated[updated.length - 1] }
      last.assistant = { ...last.assistant, content }
      updated[updated.length - 1] = last
      return updated
    })
  }, [])

  const regenerate = useCallback(async () => {
    if (isLoading || turns.length === 0 || !chatId) return

    setIsLoading(true)
    try {
      // swipe가 처음이면 현재 응답을 후보 배열에 넣기
      if (swipeCandidates.length === 0) {
        const currentContent = turns[turns.length - 1].assistant.content
        setSwipeCandidates([currentContent])
      }

      const result = await api.post<{ messageId: string; content: string }>(
        `/chats/${chatId}/regenerate`, {}
      )

      setSwipeCandidates(prev => [...prev, result.content])
      setSwipeIndex(prev => prev + 1)
      replaceLastAssistantContent(result.content)
    } catch (err) {
      console.error("리롤 실패:", err)
    } finally {
      setIsLoading(false)
    }
  }, [isLoading, turns, chatId, swipeCandidates.length, replaceLastAssistantContent])

  const swipePrev = useCallback(() => {
    if (swipeIndex <= 0 || swipeCandidates.length === 0) return
    const newIndex = swipeIndex - 1
    setSwipeIndex(newIndex)
    replaceLastAssistantContent(swipeCandidates[newIndex])
  }, [swipeIndex, swipeCandidates, replaceLastAssistantContent])

  const swipeNext = useCallback(() => {
    if (swipeCandidates.length === 0 || swipeIndex >= swipeCandidates.length - 1) {
      // 후보가 없거나 마지막이면 새 리롤
      regenerate()
      return
    }
    const newIndex = swipeIndex + 1
    setSwipeIndex(newIndex)
    replaceLastAssistantContent(swipeCandidates[newIndex])
  }, [swipeCandidates, swipeIndex, regenerate, replaceLastAssistantContent])

  // ── 메시지 전송 ──

  const sendMessage = useCallback(async () => {
    if (!inputValue.trim() || isLoading || !characterId) return

    setIsLoading(true)
    const content = inputValue.trim()
    setInputValue("")

    try {
      // swipe 확정: 현재 선택된 응답을 DB에 반영
      if (swipeCandidates.length > 0) {
        const currentTurn = turns[turns.length - 1]
        await api.patch(`/messages/${currentTurn.assistant.id}`, {
          content: swipeCandidates[swipeIndex],
        })
        setSwipeCandidates([])
        setSwipeIndex(0)
      }
      let currentChatId = chatId
      if (!currentChatId) {
        const chat = await api.post<Chat>(`/characters/${characterId}/chats`, {})
        currentChatId = chat.id
        setChatId(currentChatId)
      }

      // AI 응답 생성 (유저 메시지 저장 + AI 호출 + 응답 저장을 서버에서 일괄 처리)
      await api.post(`/chats/${currentChatId}/generate`, { content })

      // 메시지 목록 새로고침
      const messages = await api.get<Message[]>(`/chats/${currentChatId}/messages`)
      const newTurns = messagesToTurns(messages)
      setTurns(newTurns)
      if (newTurns.length > 0) {
        setCurrentTurnIndex(newTurns.length - 1)
        setCurrentPageInTurn(0)
      }
    } finally {
      setIsLoading(false)
    }
  }, [inputValue, isLoading, characterId, chatId, swipeCandidates, swipeIndex, turns])

  return {
    chatId, turns, currentTurn,
    currentTurnIndex, totalTurns,
    leftPage, rightPage,
    currentPageInTurn: spreadStart, totalPages,
    canGoBack, canGoForward,
    goBack, goForward, goToTurn, goToLatest,
    inputValue, setInputValue,
    isLoading, sendMessage,
    readingAreaRef,
    regenerate, swipePrev, swipeNext,
    swipeCandidates, swipeIndex,
  }
}
