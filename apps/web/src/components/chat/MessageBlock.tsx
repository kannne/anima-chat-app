"use client"

import { useState, useRef, useEffect } from "react"
import type { ChatMessage } from "@/hooks/useChat"
import {
  Copy, Pencil, Trash2, Languages, RotateCcw, MoreHorizontal,
} from "lucide-react"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

interface MessageBlockProps {
  message: ChatMessage
  label: string
}

const ACTIONS = [
  { icon: Copy, label: "복사", key: "copy" },
  { icon: Pencil, label: "편집", key: "edit" },
  { icon: Trash2, label: "삭제", key: "delete" },
  { icon: Languages, label: "번역", key: "translate" },
  { icon: RotateCcw, label: "리롤", key: "reroll" },
] as const

export function MessageBlock({ message, label }: MessageBlockProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0
    }
  }, [message.id])

  const handleAction = (key: string) => {
    // TODO: implement actions
    console.log(key, message.id)
  }

  return (
    <div className="anima-message group relative flex flex-col gap-2">
      {/* Label + Actions */}
      <div className="anima-ui flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-widest text-anima-ink-faint select-none">
          {label}
        </span>

        <div className="anima-message-actions">
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
              className="flex h-7 w-7 items-center justify-center rounded-md text-anima-ink-faint transition-colors hover:bg-anima-divider hover:text-anima-ink"
              aria-label="메시지 메뉴"
            >
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="anima-ui min-w-[140px]">
              {ACTIONS.map(({ icon: Icon, label: actionLabel, key }) => (
                <DropdownMenuItem
                  key={key}
                  onClick={() => handleAction(key)}
                  className="gap-2 text-sm"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {actionLabel}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Message content */}
      <div
        ref={contentRef}
        className="whitespace-pre-wrap text-[1.1375rem] leading-[2.015rem]"
      >
        {message.content}
      </div>
    </div>
  )
}
