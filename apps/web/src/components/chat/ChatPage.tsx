"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import type { PageContent } from "@/types/chat"
import { Copy, Pencil, Trash2, Languages, ChevronLeft, ChevronRight } from "lucide-react"
import { PartialEdit } from "@/components/chat/PartialEdit"
import { api } from "@/lib/api"

interface ChatPageProps {
  page: PageContent | null
  side: "left" | "right"
  pageKey: string
  turnIndex?: number
  /** 현재 turn의 메시지 정보 (액션 연동용) */
  userMessage?: { id: string; content: string } | null
  assistantMessage?: { id: string; content: string } | null
  /** Swipe 핸들러 */
  onSwipePrev?: () => void
  onSwipeNext?: () => void
  /** 번역 핸들러 */
  onTranslate?: (messageId: string) => void
  /** 메시지 내용 변경 콜백 (편집/삭제 후) */
  onMessageUpdate?: (messageId: string, newContent: string) => void
  /** 메시지 삭제 콜백 */
  onMessageDelete?: (messageId: string) => void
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

export function ChatPage({
  page, side, pageKey, turnIndex,
  userMessage, assistantMessage,
  onSwipePrev, onSwipeNext,
  onTranslate, onMessageUpdate, onMessageDelete,
}: ChatPageProps) {
  const [animClass, setAnimClass] = useState("")
  const [editingUser, setEditingUser] = useState(false)
  const [editingChar, setEditingChar] = useState(false)
  const [editValue, setEditValue] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)
  const charContentRef = useRef<HTMLDivElement>(null)
  const userContentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setAnimClass("anima-page-enter")
    const timer = setTimeout(() => setAnimClass(""), 350)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    return () => clearTimeout(timer)
  }, [pageKey])

  const handleUserAction = useCallback((key: string) => {
    if (!userMessage) return
    switch (key) {
      case "copy":
        navigator.clipboard.writeText(userMessage.content)
        break
      case "edit":
        setEditValue(userMessage.content)
        setEditingUser(true)
        break
      case "delete":
        onMessageDelete?.(userMessage.id)
        break
    }
  }, [userMessage, onMessageDelete])

  const handleCharAction = useCallback((key: string) => {
    if (!assistantMessage) return
    switch (key) {
      case "copy":
        navigator.clipboard.writeText(assistantMessage.content)
        break
      case "edit":
        setEditValue(assistantMessage.content)
        setEditingChar(true)
        break
      case "delete":
        onMessageDelete?.(assistantMessage.id)
        break
      case "translate":
        onTranslate?.(assistantMessage.id)
        break
      case "prev-branch":
        onSwipePrev?.()
        break
      case "next-branch":
        onSwipeNext?.()
        break
    }
  }, [assistantMessage, onMessageDelete, onTranslate, onSwipePrev, onSwipeNext])

  const saveEdit = useCallback(async (messageId: string, isUser: boolean) => {
    await api.patch(`/messages/${messageId}`, { content: editValue })
    onMessageUpdate?.(messageId, editValue)
    if (isUser) setEditingUser(false)
    else setEditingChar(false)
  }, [editValue, onMessageUpdate])

  const cancelEdit = useCallback((isUser: boolean) => {
    if (isUser) setEditingUser(false)
    else setEditingChar(false)
    setEditValue("")
  }, [])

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
              <ActionBar actions={USER_ACTIONS} onAction={handleUserAction} />
            </div>
          </div>

          {editingUser && userMessage ? (
            <EditArea
              value={editValue}
              onChange={setEditValue}
              onSave={() => saveEdit(userMessage.id, true)}
              onCancel={() => cancelEdit(true)}
            />
          ) : (
            <div ref={userContentRef} className="whitespace-pre-wrap text-[1.1375rem] leading-[2.015rem]">
              {page.userContent}
            </div>
          )}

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
            <ActionBar actions={CHAR_ACTIONS} onAction={handleCharAction} />
          </div>
        </div>
      )}

      {/* Character response paragraphs */}
      {editingChar && assistantMessage ? (
        <EditArea
          value={editValue}
          onChange={setEditValue}
          onSave={() => saveEdit(assistantMessage.id, false)}
          onCancel={() => cancelEdit(false)}
        />
      ) : (
        <div ref={charContentRef}>
          {page.paragraphs.map((para, i) => (
            <p key={i} className="whitespace-pre-wrap text-[1.1375rem] leading-[2.015rem] mb-3">
              {para}
            </p>
          ))}
        </div>
      )}

      {/* 드래그 부분 편집 — User */}
      {userMessage && !editingUser && (
        <PartialEdit
          messageContent={userMessage.content}
          messageId={userMessage.id}
          containerRef={userContentRef}
          onSave={(newContent) => onMessageUpdate?.(userMessage.id, newContent)}
        />
      )}

      {/* 드래그 부분 편집 — Character */}
      {assistantMessage && !editingChar && (
        <PartialEdit
          messageContent={assistantMessage.content}
          messageId={assistantMessage.id}
          containerRef={charContentRef}
          onSave={(newContent) => onMessageUpdate?.(assistantMessage.id, newContent)}
        />
      )}
    </div>
  )
}

function ActionBar({ actions, onAction }: { actions: ActionDef[]; onAction?: (key: string) => void; visible?: boolean }) {
  return (
    <div className="flex items-center gap-0.5 anima-message-actions">
      {actions.map(({ icon: Icon, key }) => (
        <button
          key={key}
          type="button"
          onClick={() => onAction?.(key)}
          className="flex h-6 w-6 items-center justify-center rounded-md text-anima-ink-faint transition-colors hover:bg-anima-divider hover:text-anima-ink"
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  )
}

function EditArea({
  value, onChange, onSave, onCancel,
}: {
  value: string
  onChange: (v: string) => void
  onSave: () => void
  onCancel: () => void
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (ref.current) {
      ref.current.focus()
      ref.current.style.height = "auto"
      ref.current.style.height = `${ref.current.scrollHeight}px`
    }
  }, [])

  return (
    <div className="flex flex-col gap-2">
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          e.target.style.height = "auto"
          e.target.style.height = `${e.target.scrollHeight}px`
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            onSave()
          }
          if (e.key === "Escape") {
            e.preventDefault()
            onCancel()
          }
        }}
        className="w-full resize-none rounded border border-anima-divider bg-anima-page-alt p-3 text-[1.1375rem] leading-[2.015rem] outline-none focus:border-anima-accent"
      />
      <div className="anima-ui flex justify-end gap-2">
        <button onClick={onCancel} className="rounded px-3 py-1 text-sm text-anima-ink-muted hover:bg-anima-divider">
          취소
        </button>
        <button onClick={onSave} className="rounded bg-anima-accent px-3 py-1 text-sm text-white hover:bg-anima-accent-hover">
          저장
        </button>
      </div>
    </div>
  )
}
