"use client"

import { useChat } from "@/hooks/useChat"
import { useCharacters } from "@/hooks/useCharacters"
import { ChatPage } from "@/components/chat/ChatPage"
import { ChatInput } from "@/components/chat/ChatInput"
import { PageNavigator } from "@/components/chat/PageNavigator"
import { TopMenuBar } from "@/components/menu/TopMenuBar"
import { EmptyState } from "@/components/chat/EmptyState"

export default function Home() {
  const { characters, selectedId, select } = useCharacters()
  const {
    chatId,
    totalTurns, currentTurnIndex,
    leftPage, rightPage,
    currentPageInTurn, totalPages,
    canGoBack, canGoForward,
    goBack, goForward, goToTurn,
    inputValue, setInputValue,
    isLoading, sendMessage,
    readingAreaRef,
  } = useChat(selectedId)

  const isEmpty = totalTurns === 0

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
              />
            </div>
            <div className="anima-gutter shrink-0" />
            <div className="min-w-0 flex-1 overflow-hidden">
              <ChatPage
                page={rightPage}
                side="right"
                pageKey={`${currentTurnIndex}-${currentPageInTurn}-R`}
                turnIndex={currentTurnIndex}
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
