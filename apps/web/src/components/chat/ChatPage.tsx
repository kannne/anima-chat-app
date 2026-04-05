"use client"

import { useState, useEffect, useRef } from "react"
import type { PageContent } from "@/types/chat"
import { Copy, Pencil, Trash2, Languages, ChevronLeft, ChevronRight } from "lucide-react"

interface ChatPageProps {
  page: PageContent | null
  side: "left" | "right"
  pageKey: string
  turnIndex?: number
}

interface ActionDef {
  icon: typeof Copy
  label: string
  key: string
}

const USER_ACTIONS: ActionDef[] = [
  { icon: Copy, label: "복사", key: "copy" },
  { icon: Pencil, label: "편집", key: "edit" },
  { icon: Trash2, label: "삭제", key: "delete" },
]

const CHAR_ACTIONS: ActionDef[] = [
  { icon: Copy, label: "복사", key: "copy" },
  { icon: Pencil, label: "편집", key: "edit" },
  { icon: Trash2, label: "삭제", key: "delete" },
  { icon: Languages, label: "번역", key: "translate" },
  { icon: ChevronLeft, label: "이전 응답", key: "prev-branch" },
  { icon: ChevronRight, label: "다음 응답", key: "next-branch" },
]

function ActionBar({ actions, visible }: { actions: ActionDef[]; visible?: boolean }) {
  return (
    <div className={`flex items-center gap-0.5 ${visible ? "" : "anima-message-actions"}`}>
      {actions.map(({ icon: Icon, key }) => (
        <button
          key={key}
          type="button"
          onClick={() => console.log(key)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-anima-ink-faint transition-colors hover:bg-anima-divider hover:text-anima-ink"
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  )
}

export function ChatPage({ page, side, pageKey, turnIndex }: ChatPageProps) {
  const [animClass, setAnimClass] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setAnimClass("anima-page-enter")
    const timer = setTimeout(() => setAnimClass(""), 350)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    return () => clearTimeout(timer)
  }, [pageKey])

  if (!page) {
    return (
      <div className={`anima-page flex h-full items-center justify-center ${side === "right" ? "anima-page-alt" : ""}`}>
        <p className="text-anima-ink-faint text-sm anima-ui select-none">
          &nbsp;
        </p>
      </div>
    )
  }

  return (
    <div
      ref={scrollRef}
      className={`
        anima-page anima-scroll flex h-full flex-col gap-3 overflow-x-hidden overflow-y-auto
        ${side === "right" ? "anima-page-alt" : ""}
        ${animClass}
      `}
      style={{ padding: "var(--anima-page-padding)" }}
    >
      {/* User message (첫 페이지에만) */}
      {page.userContent && (
        <>
          <div className="anima-message group anima-ui grid grid-cols-[1fr_auto_1fr] items-center select-none">
            <div />
            <span className="text-[0.65rem] font-medium uppercase tracking-[0.5em] text-anima-ink-faint">
              Input
            </span>
            <div className="flex justify-end">
              <ActionBar actions={USER_ACTIONS} />
            </div>
          </div>
          <div className="whitespace-pre-wrap text-[1.1375rem] leading-[2.015rem]">
            {page.userContent}
          </div>
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-anima-divider" />
            <span className="text-[0.6rem] font-medium uppercase tracking-[0.2em] text-anima-ink-faint select-none">
              &#x2756;
            </span>
            <div className="h-px flex-1 bg-anima-divider" />
          </div>
        </>
      )}

      {/* Character label (첫 페이지에만) */}
      {page.userContent && page.paragraphs.length > 0 && (
        <div className="anima-message group anima-ui grid grid-cols-[1fr_auto_1fr] items-center select-none">
          <div />
          <span className="text-[0.65rem] font-medium uppercase tracking-[0.5em] text-anima-ink-faint">
            Story
          </span>
          <div className="flex justify-end">
            <ActionBar actions={CHAR_ACTIONS} />
          </div>
        </div>
      )}

      {/* Character response paragraphs */}
      {page.paragraphs.map((para, i) => (
        <p key={i} className="whitespace-pre-wrap text-[1.1375rem] leading-[2.015rem]">
          {para}
        </p>
      ))}
    </div>
  )
}
