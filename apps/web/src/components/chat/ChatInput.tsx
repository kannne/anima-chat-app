"use client"

import { useRef, useCallback } from "react"
import { SendHorizontal, Loader2 } from "lucide-react"

interface ChatInputProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  isLoading: boolean
}

export function ChatInput({ value, onChange, onSend, isLoading }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        onSend()
      }
    },
    [onSend]
  )

  const handleInput = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [])

  return (
    <div className="anima-ui flex items-end gap-2 border-t border-anima-divider bg-anima-page px-4 py-3">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          handleInput()
        }}
        onKeyDown={handleKeyDown}
        placeholder="메시지를 입력하세요..."
        rows={1}
        disabled={isLoading}
        className="
          flex-1 resize-none rounded-lg border border-anima-divider bg-anima-page-alt
          px-4 py-2.5 text-sm text-anima-ink
          placeholder:text-anima-ink-faint
          focus:border-anima-accent focus:outline-none
          disabled:opacity-50
          transition-colors
        "
      />
      <button
        onClick={onSend}
        disabled={isLoading || !value.trim()}
        className="
          flex h-10 w-10 shrink-0 items-center justify-center
          rounded-lg bg-anima-accent text-white
          transition-colors
          hover:bg-anima-accent-hover
          disabled:opacity-30 disabled:cursor-not-allowed
        "
        aria-label="전송"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <SendHorizontal className="h-4 w-4" />
        )}
      </button>
    </div>
  )
}
