"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Copy,
  Check,
  GripVertical,
} from "lucide-react"
import { api } from "@/lib/api"

// ── 타입 정의 ──

type PlainItem = {
  type: "plain" | "jailbreak"
  type2?: "normal" | "main" | "globalNote"
  text: string
  role: "user" | "bot" | "system"
  name?: string
}

type SlotItem = {
  type: "description" | "persona" | "lorebook" | "memory" | "postEverything"
  innerFormat?: string
  name?: string
}

type ChatItem = {
  type: "chat"
  rangeStart?: number
  rangeEnd?: number | "end"
  name?: string
}

type AuthorNoteItem = {
  type: "authornote"
  innerFormat?: string
  defaultText?: string
  name?: string
}

type PromptItem = PlainItem | SlotItem | ChatItem | AuthorNoteItem

interface PromptTemplate {
  id: string
  name: string
  items: PromptItem[]
  config?: Record<string, unknown>
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

type PromptItemType = PromptItem["type"]

const ITEM_TYPE_LABELS: Record<PromptItemType, string> = {
  plain: "순수 프롬프트",
  jailbreak: "탈옥 프롬프트",
  description: "캐릭터 설명",
  persona: "페르소나 프롬프트",
  lorebook: "로어북",
  memory: "장기 기억",
  chat: "대화 히스토리",
  authornote: "작가의 노트",
  postEverything: "최종 삽입 프롬프트",
}

const ROLE_LABELS: Record<string, string> = {
  user: "User",
  bot: "Bot",
  system: "System",
}

// ── 유틸 ──

function createDefaultItem(type: PromptItemType): PromptItem {
  switch (type) {
    case "plain":
    case "jailbreak":
      return { type, text: "", role: "system" }
    case "description":
    case "persona":
    case "lorebook":
    case "memory":
    case "postEverything":
      return { type, innerFormat: "{{slot}}" }
    case "chat":
      return { type, rangeStart: 0, rangeEnd: "end" }
    case "authornote":
      return { type, innerFormat: "{{slot}}", defaultText: "" }
  }
}

function getItemPreview(item: PromptItem): string {
  if ("text" in item && item.text) {
    return item.text.slice(0, 60) + (item.text.length > 60 ? "..." : "")
  }
  if ("innerFormat" in item && item.innerFormat) {
    return `innerFormat: ${item.innerFormat.slice(0, 40)}`
  }
  if (item.type === "chat") {
    const ci = item as ChatItem
    return `range: ${ci.rangeStart ?? 0} ~ ${ci.rangeEnd ?? "end"}`
  }
  return ""
}

function isTextType(type: PromptItemType): type is "plain" | "jailbreak" {
  return type === "plain" || type === "jailbreak"
}

function isSlotType(type: PromptItemType): type is "description" | "persona" | "lorebook" | "memory" | "postEverything" {
  return type === "description" || type === "persona" || type === "lorebook" || type === "memory" || type === "postEverything"
}

function patchItem(item: PromptItem, patch: Partial<{ name: string | undefined }>): PromptItem {
  if (isTextType(item.type)) return { ...(item as PlainItem), ...patch }
  if (isSlotType(item.type)) return { ...(item as SlotItem), ...patch }
  if (item.type === "chat") return { ...(item as ChatItem), ...patch }
  return { ...(item as AuthorNoteItem), ...patch }
}

// ── 블록 편집 폼 ──

function BlockEditForm({
  item,
  onChange,
}: {
  item: PromptItem
  onChange: (updated: PromptItem) => void
}) {
  const handleTypeChange = (newType: PromptItemType) => {
    onChange(createDefaultItem(newType))
  }

  return (
    <div className="space-y-3 pt-3">
      {/* 타입 선택 */}
      <FormField label="타입">
        <select
          value={item.type}
          onChange={(e) => handleTypeChange(e.target.value as PromptItemType)}
          className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
        >
          {Object.entries(ITEM_TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </FormField>

      {/* 이름 (모든 타입 공통, 선택) */}
      <FormField label="이름 (선택)">
        <input
          value={item.name ?? ""}
          onChange={(e) => {
            const patch = { name: e.target.value || undefined }
            onChange(patchItem(item, patch))
          }}
          placeholder="블록 이름"
          className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
        />
      </FormField>

      {/* plain / jailbreak */}
      {isTextType(item.type) && (() => {
        const pi = item as PlainItem
        return (
          <>
            <FormField label="Role">
              <select
                value={pi.role}
                onChange={(e) =>
                  onChange({ ...pi, role: e.target.value as PlainItem["role"] })
                }
                className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
              >
                <option value="system">System</option>
                <option value="user">User</option>
                <option value="bot">Bot</option>
              </select>
            </FormField>
            {pi.type === "plain" && (
              <FormField label="서브타입 (선택)">
                <select
                  value={pi.type2 ?? "normal"}
                  onChange={(e) => {
                    const v = e.target.value as PlainItem["type2"]
                    onChange({ ...pi, type2: v === "normal" ? undefined : v })
                  }}
                  className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                >
                  <option value="normal">normal</option>
                  <option value="main">main</option>
                  <option value="globalNote">globalNote</option>
                </select>
              </FormField>
            )}
            <FormField label="텍스트">
              <textarea
                value={pi.text}
                onChange={(e) => onChange({ ...pi, text: e.target.value })}
                rows={6}
                placeholder="프롬프트 내용을 입력하세요..."
                className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm font-mono leading-relaxed"
              />
            </FormField>
          </>
        )
      })()}

      {/* description / persona / lorebook / memory */}
      {isSlotType(item.type) && (() => {
        const si = item as SlotItem
        return (
          <FormField label='innerFormat ({{slot}}으로 내용 삽입)'>
            <textarea
              value={si.innerFormat ?? ""}
              onChange={(e) => onChange({ ...si, innerFormat: e.target.value })}
              rows={4}
              placeholder="{{slot}}"
              className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm font-mono leading-relaxed"
            />
          </FormField>
        )
      })()}

      {/* chat */}
      {item.type === "chat" && (() => {
        const ci = item as ChatItem
        return (
          <div className="grid grid-cols-2 gap-3">
            <FormField label="rangeStart">
              <input
                type="number"
                value={ci.rangeStart ?? 0}
                onChange={(e) =>
                  onChange({ ...ci, rangeStart: parseInt(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
              />
            </FormField>
            <FormField label='rangeEnd (숫자 또는 "end")'>
              <input
                value={String(ci.rangeEnd ?? "end")}
                onChange={(e) => {
                  const v = e.target.value.trim()
                  const parsed = parseInt(v)
                  onChange({
                    ...ci,
                    rangeEnd: v === "end" || v === "" ? "end" : isNaN(parsed) ? "end" : parsed,
                  })
                }}
                placeholder="end"
                className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
              />
            </FormField>
          </div>
        )
      })()}

      {/* authornote */}
      {item.type === "authornote" && (() => {
        const ai = item as AuthorNoteItem
        return (
          <>
            <FormField label='innerFormat ({{slot}}으로 내용 삽입)'>
              <textarea
                value={ai.innerFormat ?? ""}
                onChange={(e) => onChange({ ...ai, innerFormat: e.target.value })}
                rows={3}
                placeholder="{{slot}}"
                className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm font-mono leading-relaxed"
              />
            </FormField>
            <FormField label="defaultText">
              <textarea
                value={ai.defaultText ?? ""}
                onChange={(e) => onChange({ ...ai, defaultText: e.target.value })}
                rows={3}
                placeholder="기본 작가 노트 텍스트"
                className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm font-mono leading-relaxed"
              />
            </FormField>
          </>
        )
      })()}
    </div>
  )
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-anima-ink-faint">{label}</label>
      {children}
    </div>
  )
}

// ── 메인 컴포넌트 ──

export default function PromptEditor({
  onMessage,
}: {
  onMessage: (msg: string) => void
}) {
  const [templates, setTemplates] = useState<PromptTemplate[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [items, setItems] = useState<PromptItem[]>([])
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [templateName, setTemplateName] = useState("")
  const [isDefault, setIsDefault] = useState(false)

  // 템플릿 목록 로드
  const loadTemplates = useCallback(async () => {
    try {
      const list = await api.get<PromptTemplate[]>("/prompt-templates")
      setTemplates(list)
      return list
    } catch {
      setTemplates([])
      return []
    }
  }, [])

  useEffect(() => {
    loadTemplates().then((list) => {
      if (list.length > 0) {
        const def = list.find((t) => t.isDefault) ?? list[0]
        selectTemplate(def)
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const selectTemplate = (tpl: PromptTemplate) => {
    setSelectedId(tpl.id)
    setItems(structuredClone(tpl.items))
    setTemplateName(tpl.name)
    setIsDefault(tpl.isDefault)
    setExpandedIdx(null)
    setDirty(false)
  }

  const handleSelectChange = (id: string) => {
    const tpl = templates.find((t) => t.id === id)
    if (tpl) selectTemplate(tpl)
  }

  // 블록 조작
  const updateItem = (idx: number, updated: PromptItem) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? updated : item)))
    setDirty(true)
  }

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= items.length) return
    setItems((prev) => {
      const next = [...prev]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return next
    })
    setExpandedIdx((prev) => (prev === idx ? target : prev))
    setDirty(true)
  }

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx))
    setExpandedIdx((prev) => {
      if (prev === idx) return null
      if (prev !== null && prev > idx) return prev - 1
      return prev
    })
    setDirty(true)
  }

  const addItem = () => {
    const newItem = createDefaultItem("plain")
    setItems((prev) => [...prev, newItem])
    setExpandedIdx(items.length)
    setDirty(true)
  }

  // 저장
  const save = async () => {
    if (!selectedId) return
    setSaving(true)
    try {
      await api.patch(`/prompt-templates/${selectedId}`, {
        name: templateName,
        items,
        isDefault,
      })
      await loadTemplates()
      setDirty(false)
      onMessage("프롬프트 템플릿 저장 완료")
    } catch (e) {
      onMessage(`저장 실패: ${e instanceof Error ? e.message : "알 수 없는 오류"}`)
    } finally {
      setSaving(false)
    }
  }

  // 새 템플릿 생성
  const createTemplate = async () => {
    try {
      const created = await api.post<PromptTemplate>("/prompt-templates", {
        name: "새 템플릿",
        items: [],
        isDefault: false,
      })
      const list = await loadTemplates()
      const found = list.find((t) => t.id === created.id)
      if (found) selectTemplate(found)
      onMessage("새 템플릿이 생성되었습니다")
    } catch (e) {
      onMessage(`생성 실패: ${e instanceof Error ? e.message : "알 수 없는 오류"}`)
    }
  }

  // 복제
  const duplicateTemplate = async () => {
    if (!selectedId) return
    const current = templates.find((t) => t.id === selectedId)
    if (!current) return
    try {
      const created = await api.post<PromptTemplate>("/prompt-templates", {
        name: `${current.name} (복사)`,
        items: structuredClone(current.items),
        config: current.config ? structuredClone(current.config) : undefined,
        isDefault: false,
      })
      const list = await loadTemplates()
      const found = list.find((t) => t.id === created.id)
      if (found) selectTemplate(found)
      onMessage("템플릿이 복제되었습니다")
    } catch (e) {
      onMessage(`복제 실패: ${e instanceof Error ? e.message : "알 수 없는 오류"}`)
    }
  }

  // 삭제
  const deleteTemplate = async () => {
    if (!selectedId) return
    const current = templates.find((t) => t.id === selectedId)
    if (!current) return
    if (current.isDefault) {
      onMessage("기본 템플릿은 삭제할 수 없습니다")
      return
    }
    if (!confirm(`"${current.name}" 템플릿을 삭제하시겠습니까?`)) return
    try {
      await api.delete(`/prompt-templates/${selectedId}`)
      const list = await loadTemplates()
      if (list.length > 0) {
        const def = list.find((t) => t.isDefault) ?? list[0]
        selectTemplate(def)
      } else {
        setSelectedId(null)
        setItems([])
        setTemplateName("")
        setIsDefault(false)
      }
      onMessage("템플릿이 삭제되었습니다")
    } catch (e) {
      onMessage(`삭제 실패: ${e instanceof Error ? e.message : "알 수 없는 오류"}`)
    }
  }

  return (
    <div className="space-y-4">
      {/* ── 상단: 템플릿 선택/관리 ── */}
      <div className="rounded-lg border border-anima-divider bg-anima-page-alt p-4 space-y-3">
        <div className="flex items-center gap-2">
          <select
            value={selectedId ?? ""}
            onChange={(e) => handleSelectChange(e.target.value)}
            className="flex-1 rounded-lg border border-anima-divider bg-anima-page px-4 py-2 text-sm"
          >
            {templates.length === 0 && (
              <option value="">템플릿 없음</option>
            )}
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} {t.isDefault ? "(기본)" : ""}
              </option>
            ))}
          </select>
          <button
            onClick={createTemplate}
            title="새 템플릿"
            className="rounded-lg border border-anima-divider p-2 text-anima-ink-muted hover:bg-anima-page hover:text-anima-ink"
          >
            <Plus size={16} />
          </button>
          <button
            onClick={duplicateTemplate}
            disabled={!selectedId}
            title="복제"
            className="rounded-lg border border-anima-divider p-2 text-anima-ink-muted hover:bg-anima-page hover:text-anima-ink disabled:opacity-30"
          >
            <Copy size={16} />
          </button>
          <button
            onClick={deleteTemplate}
            disabled={!selectedId}
            title="삭제"
            className="rounded-lg border border-anima-divider p-2 text-red-400 hover:bg-anima-page hover:text-red-300 disabled:opacity-30"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {selectedId && (
          <div className="flex items-center gap-3">
            <input
              value={templateName}
              onChange={(e) => {
                setTemplateName(e.target.value)
                setDirty(true)
              }}
              placeholder="템플릿 이름"
              className="flex-1 rounded-lg border border-anima-divider bg-anima-page px-4 py-2 text-sm"
            />
            <label className="flex items-center gap-1.5 text-xs text-anima-ink-faint whitespace-nowrap cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => {
                  setIsDefault(e.target.checked)
                  setDirty(true)
                }}
                className="accent-anima-accent"
              />
              기본 템플릿
            </label>
          </div>
        )}
      </div>

      {/* ── 블록 리스트 ── */}
      {selectedId && (
        <div className="space-y-2">
          {items.map((item, idx) => {
            const isExpanded = expandedIdx === idx
            return (
              <div
                key={idx}
                className="rounded-lg border border-anima-divider bg-anima-page-alt overflow-hidden"
              >
                {/* 블록 헤더 (접힌 상태) */}
                <div
                  className="flex items-center gap-2 px-4 py-2.5 cursor-pointer select-none hover:bg-anima-page/50"
                  onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                >
                  <GripVertical size={14} className="text-anima-ink-faint shrink-0" />
                  <span className="rounded bg-anima-accent/15 px-2 py-0.5 text-xs font-medium text-anima-accent shrink-0">
                    {ITEM_TYPE_LABELS[item.type]}
                  </span>
                  {"role" in item && item.role && (
                    <span className="rounded bg-anima-page px-1.5 py-0.5 text-xs text-anima-ink-faint shrink-0">
                      {ROLE_LABELS[item.role] ?? item.role}
                    </span>
                  )}
                  {item.name && (
                    <span className="text-xs font-medium text-anima-ink truncate">
                      {item.name}
                    </span>
                  )}
                  <span className="flex-1 text-xs text-anima-ink-faint truncate">
                    {!item.name && getItemPreview(item)}
                  </span>

                  {/* 조작 버튼 */}
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 text-anima-ink-faint hover:text-anima-ink disabled:opacity-20"
                      title="위로"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      className="p-1 text-anima-ink-faint hover:text-anima-ink disabled:opacity-20"
                      title="아래로"
                    >
                      <ChevronDown size={14} />
                    </button>
                    <button
                      onClick={() => removeItem(idx)}
                      className="p-1 text-red-400/70 hover:text-red-400"
                      title="삭제"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* 블록 편집 폼 (확장 시) */}
                {isExpanded && (
                  <div className="border-t border-anima-divider px-4 pb-4">
                    <BlockEditForm
                      item={item}
                      onChange={(updated) => updateItem(idx, updated)}
                    />
                  </div>
                )}
              </div>
            )
          })}

          {/* 블록 추가 버튼 */}
          <button
            onClick={addItem}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-anima-divider py-3 text-sm text-anima-ink-faint hover:border-anima-accent hover:text-anima-accent transition-colors"
          >
            <Plus size={16} />
            블록 추가
          </button>
        </div>
      )}

      {/* 템플릿이 없을 때 */}
      {!selectedId && templates.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-12 text-anima-ink-faint">
          <p className="text-sm">프롬프트 템플릿이 없습니다</p>
          <button
            onClick={createTemplate}
            className="rounded-lg bg-anima-accent px-4 py-2 text-sm text-white"
          >
            첫 템플릿 만들기
          </button>
        </div>
      )}

      {/* ── 하단: 저장 버튼 ── */}
      {selectedId && (
        <div className="flex items-center justify-end gap-3 pt-2">
          {dirty && (
            <span className="text-xs text-amber-400">변경사항이 있습니다</span>
          )}
          <button
            onClick={save}
            disabled={saving || !dirty}
            className="flex items-center gap-2 rounded-lg bg-anima-accent px-6 py-2 text-sm text-white disabled:opacity-40"
          >
            {saving ? (
              "저장 중..."
            ) : (
              <>
                <Check size={14} />
                저장
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
