"use client"

import { useRef, useState, useCallback } from "react"
import { SendHorizontal, Loader2 } from "lucide-react"

interface ChatInputProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  isLoading: boolean
}

export function ChatInput({ value, onChange, onSend, isLoading }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [inputHeight, setInputHeight] = useState<number | undefined>(undefined)

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        onSend()
      }
    },
    [onSend]
  )

  const MAX_HEIGHT = 200

  const handleInput = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    const h = Math.min(el.scrollHeight, MAX_HEIGHT)
    el.style.height = `${h}px`
    if (el.scrollHeight > MAX_HEIGHT) {
      el.style.overflowY = "auto"
      el.classList.add("anima-scroll")
    } else {
      el.style.overflowY = "hidden"
      el.classList.remove("anima-scroll")
    }
    setInputHeight(h)
  }, [])

  return (
    <div className="anima-ui flex items-end gap-3 mx-auto w-full max-w-4xl px-2 py-3">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          handleInput()
        }}
        onKeyDown={handleKeyDown}
        rows={1}
        disabled={isLoading}
        className="
          flex-1 resize-none overflow-hidden rounded-xl border border-anima-divider bg-anima-page-alt
          px-5 py-3 text-lg text-anima-ink font-[family-name:var(--anima-font-body)]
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
          flex shrink-0 items-center justify-center
          rounded-xl bg-anima-accent text-white
          transition-[colors,height] duration-200
          hover:bg-anima-accent-hover
          disabled:opacity-30 disabled:cursor-not-allowed
        "
        style={{ height: inputHeight, minWidth: 48, minHeight: 48 }}
        aria-label="전송"
      >
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <SendHorizontal className="h-5 w-5" />
        )}
      </button>
    </div>
  )
}
