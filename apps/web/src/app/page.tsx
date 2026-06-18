"use client"

import { useCallback } from "react"
import { useChat } from "@/hooks/useChat"
import { useCharacters } from "@/hooks/useCharacters"
import { ChatPage } from "@/components/chat/ChatPage"
import { ChatInput } from "@/components/chat/ChatInput"
import { PageNavigator } from "@/components/chat/PageNavigator"
import { TopMenuBar } from "@/components/menu/TopMenuBar"
import { EmptyState } from "@/components/chat/EmptyState"
import { api } from "@/lib/api"

export default function Home() {
  const { characters, selectedId, select } = useCharacters()
  const {
    chatId,
    turns, currentTurn,
    totalTurns, currentTurnIndex,
    leftPage, rightPage,
    currentPageInTurn, totalPages,
    canGoBack, canGoForward,
    goBack, goForward, goToTurn,
    inputValue, setInputValue,
    isLoading, sendMessage,
    readingAreaRef,
    regenerate, swipePrev, swipeNext,
    swipeCandidates, swipeIndex,
  } = useChat(selectedId)

  const isEmpty = totalTurns === 0

  // 현재 turn의 메시지 정보
  const userMessage = currentTurn
    ? { id: currentTurn.user.id, content: currentTurn.user.content }
    : null
  const assistantMessage = currentTurn
    ? { id: currentTurn.assistant.id, content: currentTurn.assistant.content }
    : null

  const handleTranslate = useCallback(async (messageId: string) => {
    try {
      await api.post(`/messages/${messageId}/translate`, {})
    } catch (err) {
      console.error("번역 실패:", err)
    }
  }, [])

  const handleMessageUpdate = useCallback((messageId: string, newContent: string) => {
    // TODO: turns 상태 새로고침 (현재는 다음 네비게이션 시 반영)
  }, [])

  const handleMessageDelete = useCallback(async (messageId: string) => {
    try {
      await api.delete(`/messages/${messageId}`)
      // TODO: turns 상태 새로고침
    } catch (err) {
      console.error("삭제 실패:", err)
    }
  }, [])

  return (
    <div className="relative flex h-full flex-col">
      {/* Top Menu Bar */}
      <TopMenuBar
        characters={characters}
        selectedCharacterId={selectedId}
        onSelectCharacter={select}
        currentTurnIndex={currentTurnIndex}
        totalTurns={totalTurns}
        onGoToTurn={goToTurn}
      />

      {/* Main Reading Area */}
      <div ref={readingAreaRef} className="relative flex flex-1 overflow-hidden pt-6">
        <PageNavigator direction="left" disabled={!canGoBack} onClick={goBack} />

        {isEmpty ? (
          <>
            <EmptyState />
            <div className="anima-gutter shrink-0" />
            <EmptyState />
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1 overflow-hidden">
              <ChatPage
                page={leftPage}
                side="left"
                pageKey={`${currentTurnIndex}-${currentPageInTurn}-L`}
                turnIndex={currentTurnIndex}
                userMessage={userMessage}
                assistantMessage={assistantMessage}
                onSwipePrev={swipePrev}
                onSwipeNext={swipeNext}
                onTranslate={handleTranslate}
                onMessageUpdate={handleMessageUpdate}
                onMessageDelete={handleMessageDelete}
              />
            </div>
            <div className="anima-gutter shrink-0" />
            <div className="min-w-0 flex-1 overflow-hidden">
              <ChatPage
                page={rightPage}
                side="right"
                pageKey={`${currentTurnIndex}-${currentPageInTurn}-R`}
                turnIndex={currentTurnIndex}
                userMessage={userMessage}
                assistantMessage={assistantMessage}
                onSwipePrev={swipePrev}
                onSwipeNext={swipeNext}
                onTranslate={handleTranslate}
                onMessageUpdate={handleMessageUpdate}
                onMessageDelete={handleMessageDelete}
              />
            </div>
          </>
        )}

        <PageNavigator direction="right" disabled={!canGoForward} onClick={goForward} />

        {/* Page indicator (overlay) */}
        {!isEmpty && totalPages > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
            <span className="anima-ui text-[0.65rem] tracking-widest text-anima-ink-faint/80 select-none">
              {currentPageInTurn + 1} <>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</>
              {rightPage && currentPageInTurn + 2}
            </span>
          </div>
        )}
      </div>

      {/* Input */}
      <ChatInput
        value={inputValue}
        onChange={setInputValue}
        onSend={sendMessage}
        isLoading={isLoading}
      />
    </div>
  )
}
