"use client"

import { useChat } from "@/hooks/useChat"
import { ChatPage } from "@/components/chat/ChatPage"
import { ChatInput } from "@/components/chat/ChatInput"
import { PageNavigator } from "@/components/chat/PageNavigator"
import { TopMenuBar } from "@/components/menu/TopMenuBar"
import { EmptyState } from "@/components/chat/EmptyState"

export default function Home() {
  const {
    totalTurns, currentTurnIndex,
    leftPage, rightPage,
    currentPageInTurn, totalPages,
    canGoBack, canGoForward,
    goBack, goForward, goToTurn,
    inputValue, setInputValue,
    isLoading, sendMessage,
  } = useChat()

  const isEmpty = totalTurns === 0

  return (
    <div className="anima-menu-trigger relative flex h-full flex-col">
      {/* Top Menu Bar */}
      <TopMenuBar
        currentTurnIndex={currentTurnIndex}
        totalTurns={totalTurns}
        onGoToTurn={goToTurn}
      />

      {/* Main Reading Area */}
      <div className="flex flex-1 overflow-hidden">
        <PageNavigator direction="left" disabled={!canGoBack} onClick={goBack} />

        {isEmpty ? (
          <EmptyState />
        ) : (
          <>
            <ChatPage
              page={leftPage}
              side="left"
              pageKey={`${currentTurnIndex}-${currentPageInTurn}-L`}
            />
            <div className="anima-gutter shrink-0" />
            <ChatPage
              page={rightPage}
              side="right"
              pageKey={`${currentTurnIndex}-${currentPageInTurn}-R`}
            />
          </>
        )}

        <PageNavigator direction="right" disabled={!canGoForward} onClick={goForward} />
      </div>

      {/* Page indicator */}
      {!isEmpty && (
        <div className="anima-ui flex items-center justify-center py-1 text-[0.6rem] tracking-widest text-anima-ink-faint select-none">
          Turn {currentTurnIndex + 1}
          {totalPages > 1 && ` — ${Math.floor(currentPageInTurn / 2) + 1} / ${Math.ceil(totalPages / 2)}`}
        </div>
      )}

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
