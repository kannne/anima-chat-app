"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { createPortal } from "react-dom"
import { Pencil, Trash2, X, Check } from "lucide-react"
import { findOriginalRange, replaceRange } from "@/lib/partial-edit"
import { api } from "@/lib/api"

interface PartialEditProps {
  messageContent: string
  messageId: string
  containerRef: React.RefObject<HTMLElement | null>
  onSave: (newContent: string) => void
}

interface PopupPosition {
  top: number
  left: number
}

const MIN_SELECTION_LENGTH = 5

export function PartialEdit({
  messageContent,
  messageId,
  containerRef,
  onSave,
}: PartialEditProps) {
  const [selectedText, setSelectedText] = useState("")
  const [popupPos, setPopupPos] = useState<PopupPosition | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editText, setEditText] = useState("")
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [saving, setSaving] = useState(false)

  const popupRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null)

  const clearSelection = useCallback(() => {
    setSelectedText("")
    setPopupPos(null)
  }, [])

  const handleSelectionChange = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    debounceRef.current = setTimeout(() => {
      if (modalOpen) return

      const selection = document.getSelection()
      if (!selection || selection.isCollapsed || !containerRef.current) {
        clearSelection()
        return
      }

      const text = selection.toString()
      if (text.length < MIN_SELECTION_LENGTH) {
        clearSelection()
        return
      }

      // 선택 영역이 containerRef 안에 있는지 확인
      const anchorNode = selection.anchorNode
      const focusNode = selection.focusNode
      if (
        !anchorNode ||
        !focusNode ||
        !containerRef.current.contains(anchorNode) ||
        !containerRef.current.contains(focusNode)
      ) {
        clearSelection()
        return
      }

      const range = selection.getRangeAt(0)
      const rect = range.getBoundingClientRect()

      setSelectedText(text)
      setPopupPos({
        top: rect.bottom + window.scrollY + 6,
        left: rect.left + window.scrollX + rect.width / 2,
      })
    }, 150)
  }, [clearSelection, containerRef, modalOpen])

  useEffect(() => {
    document.addEventListener("selectionchange", handleSelectionChange)
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange)
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [handleSelectionChange])

  // 팝업 바깥 클릭 시 닫기
  useEffect(() => {
    if (!popupPos) return

    function handleMouseDown(e: MouseEvent) {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        clearSelection()
      }
    }

    document.addEventListener("mousedown", handleMouseDown)
    return () => document.removeEventListener("mousedown", handleMouseDown)
  }, [popupPos, clearSelection])

  const openEditModal = () => {
    setEditText(selectedText)
    setModalOpen(true)
    setPopupPos(null)
  }

  const openDeleteConfirm = () => {
    setConfirmDelete(true)
    setModalOpen(true)
    setPopupPos(null)
  }

  const closeModal = () => {
    setModalOpen(false)
    setConfirmDelete(false)
    setEditText("")
    setSaving(false)
    clearSelection()
  }

  const handleSave = async (newText: string) => {
    const range = findOriginalRange(messageContent, selectedText)
    if (!range) {
      console.error("[PartialEdit] 선택한 텍스트를 원본에서 찾을 수 없습니다.")
      closeModal()
      return
    }

    const newContent = replaceRange(messageContent, range, newText)

    setSaving(true)
    try {
      await api.patch(`/messages/${messageId}`, { content: newContent })
      onSave(newContent)
    } catch (err) {
      console.error("[PartialEdit] 저장 실패:", err)
    } finally {
      closeModal()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleSave(editText)
    }
    if (e.key === "Escape") {
      e.preventDefault()
      closeModal()
    }
  }

  return (
    <>
      {/* Selection Action Popup */}
      {popupPos &&
        createPortal(
          <div
            ref={popupRef}
            className="anima-ui fixed z-50 flex items-center gap-1 rounded-lg border border-anima-divider bg-anima-page p-1 shadow-lg"
            style={{
              top: popupPos.top,
              left: popupPos.left,
              transform: "translateX(-50%)",
            }}
          >
            <button
              type="button"
              onClick={openEditModal}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-anima-ink transition-colors hover:bg-anima-accent hover:text-white"
            >
              <Pencil className="h-3 w-3" />
              Edit
            </button>
            <div className="h-4 w-px bg-anima-divider" />
            <button
              type="button"
              onClick={openDeleteConfirm}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-red-500 transition-colors hover:bg-red-500 hover:text-white dark:text-red-400"
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </button>
          </div>,
          document.body,
        )}

      {/* Modal Overlay */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "var(--anima-overlay)" }}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal()
            }}
          >
            <div
              className="anima-ui w-full max-w-lg rounded-lg bg-anima-page p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              {confirmDelete ? (
                /* Delete Confirmation */
                <>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-anima-ink">
                      선택 텍스트 삭제
                    </h3>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-anima-ink-faint transition-colors hover:bg-anima-divider hover:text-anima-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mb-4 rounded border border-anima-divider bg-anima-page-alt p-3 text-sm text-anima-ink-muted">
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-anima-ink-faint">
                      삭제될 텍스트
                    </p>
                    <p className="whitespace-pre-wrap">{selectedText}</p>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-md border border-anima-divider px-4 py-2 text-sm font-medium text-anima-ink transition-colors hover:bg-anima-page-alt"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSave("")}
                      disabled={saving}
                      className="rounded-md bg-red-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-600 disabled:opacity-50 dark:bg-red-600 dark:hover:bg-red-700"
                    >
                      {saving ? "삭제 중..." : "삭제"}
                    </button>
                  </div>
                </>
              ) : (
                /* Edit Modal */
                <>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-anima-ink">
                      텍스트 편집
                    </h3>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-anima-ink-faint transition-colors hover:bg-anima-divider hover:text-anima-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mb-2 rounded border border-anima-divider bg-anima-page-alt p-3 text-sm text-anima-ink-muted">
                    <p className="mb-1 text-xs font-medium uppercase tracking-wider text-anima-ink-faint">
                      원본 텍스트
                    </p>
                    <p className="whitespace-pre-wrap">{selectedText}</p>
                  </div>

                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    autoFocus
                    rows={Math.min(Math.max(editText.split("\n").length, 3), 12)}
                    className="mb-1 w-full resize-y rounded border border-anima-divider bg-anima-page-alt p-3 text-sm text-anima-ink outline-none transition-colors focus:border-anima-accent"
                    placeholder="수정할 텍스트를 입력하세요"
                  />
                  <p className="mb-4 text-right text-[0.65rem] text-anima-ink-faint">
                    Ctrl+Enter로 저장 / Esc로 취소
                  </p>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-md border border-anima-divider px-4 py-2 text-sm font-medium text-anima-ink transition-colors hover:bg-anima-page-alt"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSave(editText)}
                      disabled={saving || editText === selectedText}
                      className="flex items-center gap-1.5 rounded-md bg-anima-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-anima-accent-hover disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {saving ? "저장 중..." : "저장"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
