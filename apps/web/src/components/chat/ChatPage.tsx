"use client"

import { useState, useEffect, useRef } from "react"
import type { PageContent } from "@/hooks/useChat"

interface ChatPageProps {
  page: PageContent | null
  side: "left" | "right"
  pageKey: string
}

export function ChatPage({ page, side, pageKey }: ChatPageProps) {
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
      <div className={`anima-page flex flex-1 items-center justify-center ${side === "right" ? "anima-page-alt" : ""}`}>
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
        anima-page anima-scroll flex flex-1 flex-col gap-5 overflow-y-auto
        ${side === "right" ? "anima-page-alt" : ""}
        ${animClass}
      `}
      style={{ padding: "var(--anima-page-padding)" }}
    >
      {/* User message (첫 페이지에만) */}
      {page.userContent && (
        <>
          <div className="anima-ui flex items-center gap-2 select-none">
            <span className="text-[0.65rem] font-medium uppercase tracking-[0.2em] text-anima-ink-faint">
              You
            </span>
            <div className="h-px flex-1 bg-anima-divider" />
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

      {/* Character response paragraphs */}
      {page.paragraphs.map((para, i) => (
        <p key={i} className="whitespace-pre-wrap text-[1.1375rem] leading-[2.015rem]">
          {para}
        </p>
      ))}
    </div>
  )
}
