"use client"

import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"
import type { Character } from "@anima/shared"
import PromptEditor from "@/components/settings/PromptEditor"

type MenuKey =
  | "characters"
  | "persona"
  | "model"
  | "params"
  | "prompt"
  | "memory"
  | "translation"
  | "backup"

interface MenuItem {
  key: MenuKey
  label: string
}

const MENU_GROUPS: { items: MenuItem[] }[] = [
  {
    items: [
      { key: "characters", label: "캐릭터" },
      { key: "persona", label: "페르소나" },
    ],
  },
  {
    items: [
      { key: "model", label: "모델" },
      { key: "params", label: "파라미터" },
      { key: "prompt", label: "프롬프트" },
    ],
  },
  {
    items: [
      { key: "memory", label: "장기기억" },
      { key: "translation", label: "번역" },
    ],
  },
  {
    items: [
      { key: "backup", label: "백업/복원" },
    ],
  },
]

interface AppSettings {
  provider: string
  apiKey: string
  model: string
  baseUrl: string
  temperature: number
  maxTokens: number
  maxContext: number
  topP: number
  topK: number
}

const DEFAULT_SETTINGS: AppSettings = {
  provider: "openai-compatible",
  apiKey: "",
  model: "gpt-4o-mini",
  baseUrl: "",
  temperature: 0.8,
  maxTokens: 300,
  maxContext: 8000,
  topP: 1,
  topK: 0,
}

export default function SettingsPage() {
  const [activeMenu, setActiveMenu] = useState<MenuKey>("model")
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [characters, setCharacters] = useState<Character[]>([])
  const [charName, setCharName] = useState("")
  const [charDesc, setCharDesc] = useState("")
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState("")

  // 설정 + 캐릭터 로드
  useEffect(() => {
    api.get<AppSettings>("/settings").then((v) => {
      if (v && typeof v === "object") setSettings({ ...DEFAULT_SETTINGS, ...v })
    })
    api.get<Character[]>("/characters").then(setCharacters)
  }, [])

  // 설정 저장
  const saveSettings = useCallback(async () => {
    setSaving(true)
    try {
      await api.put("/settings", { value: settings })
      setMessage("저장 완료")
      setTimeout(() => setMessage(""), 2000)
    } finally {
      setSaving(false)
    }
  }, [settings])

  // 캐릭터 생성
  const createCharacter = useCallback(async () => {
    if (!charName.trim()) return
    await api.post("/characters", { name: charName, description: charDesc })
    setCharName("")
    setCharDesc("")
    api.get<Character[]>("/characters").then(setCharacters)
  }, [charName, charDesc])

  // 캐릭터 삭제
  const deleteCharacter = useCallback(async (id: string) => {
    await api.delete(`/characters/${id}`)
    api.get<Character[]>("/characters").then(setCharacters)
  }, [])

  // 프리셋 JSON import
  const importPreset = useCallback(() => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = ".json"
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      const text = await file.text()
      const preset = JSON.parse(text)

      const newSettings: AppSettings = { ...settings }

      if (preset.aiModel) {
        if (preset.aiModel.includes("gemini") || preset.apiType?.includes("google")) {
          newSettings.provider = "google"
        } else {
          newSettings.provider = "openai-compatible"
        }
        newSettings.model = preset.proxyRequestModel || preset.openrouterRequestModel || preset.aiModel
      }
      if (preset.temperature != null) newSettings.temperature = preset.temperature / 100
      if (preset.maxResponse != null) newSettings.maxTokens = preset.maxResponse
      if (preset.maxContext != null) newSettings.maxContext = preset.maxContext
      if (preset.top_p != null) newSettings.topP = preset.top_p
      if (preset.top_k != null) newSettings.topK = preset.top_k
      if (preset.forceReplaceUrl) newSettings.baseUrl = preset.forceReplaceUrl

      setSettings(newSettings)
      await api.put("/settings", { value: newSettings })

      if (preset.promptTemplate) {
        await api.post("/prompt-templates", {
          name: preset.name || file.name.replace(".json", ""),
          items: preset.promptTemplate,
          config: {
            mainPrompt: preset.mainPrompt,
            jailbreak: preset.jailbreak,
            globalNote: preset.globalNote,
          },
          isDefault: true,
        })
      }

      setMessage(`프리셋 "${preset.name || file.name}" 적용 완료`)
      setTimeout(() => setMessage(""), 3000)
    }
    input.click()
  }, [settings])

  const updateField = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((s) => ({ ...s, [key]: value }))
  }

  return (
    <div className="flex h-full flex-col bg-anima-page text-anima-ink anima-ui">
      {/* 헤더 */}
      <div className="flex items-center justify-between border-b border-anima-divider px-6 py-3">
        <h1 className="text-lg font-medium">Settings</h1>
        <a href="/" className="text-sm text-anima-ink-faint hover:text-anima-ink">← 돌아가기</a>
      </div>

      {/* 사이드바 + 콘텐츠 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 사이드바 */}
        <nav className="w-48 shrink-0 overflow-y-auto border-r border-anima-divider py-3">
          {MENU_GROUPS.map((group, gi) => (
            <div key={gi}>
              {gi > 0 && <div className="mx-4 my-2 h-px bg-anima-divider" />}
              {group.items.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setActiveMenu(item.key)}
                  className={`w-full px-6 py-2 text-left text-sm transition-colors ${
                    activeMenu === item.key
                      ? "bg-anima-accent/10 text-anima-accent font-medium"
                      : "text-anima-ink-muted hover:bg-anima-page-alt hover:text-anima-ink"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* 콘텐츠 */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-2xl space-y-4">
            {/* ── 캐릭터 ── */}
            {activeMenu === "characters" && (
              <>
                <div className="space-y-2">
                  <input
                    value={charName}
                    onChange={(e) => setCharName(e.target.value)}
                    placeholder="캐릭터 이름"
                    className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                  />
                  <textarea
                    value={charDesc}
                    onChange={(e) => setCharDesc(e.target.value)}
                    placeholder="캐릭터 설명"
                    rows={3}
                    className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                  />
                  <button
                    onClick={createCharacter}
                    disabled={!charName.trim()}
                    className="rounded-lg bg-anima-accent px-4 py-2 text-sm text-white disabled:opacity-30"
                  >
                    캐릭터 생성
                  </button>
                </div>
                <div className="space-y-2 pt-4">
                  {characters.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-lg border border-anima-divider px-4 py-3">
                      <div>
                        <div className="text-sm font-medium">{c.name}</div>
                        <div className="text-xs text-anima-ink-faint">{c.description || "설명 없음"}</div>
                      </div>
                      <button
                        onClick={() => deleteCharacter(c.id)}
                        className="text-xs text-red-400 hover:text-red-300"
                      >
                        삭제
                      </button>
                    </div>
                  ))}
                  {characters.length === 0 && (
                    <p className="text-sm text-anima-ink-faint">캐릭터가 없습니다</p>
                  )}
                </div>
              </>
            )}

            {/* ── 페르소나 ── */}
            {activeMenu === "persona" && (
              <Placeholder label="페르소나" />
            )}

            {/* ── 모델 ── */}
            {activeMenu === "model" && (
              <>
                <Field label="Provider">
                  <select
                    value={settings.provider}
                    onChange={(e) => updateField("provider", e.target.value)}
                    className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                  >
                    <option value="openai-compatible">OpenAI Compatible</option>
                    <option value="google">Google Gemini</option>
                    <option value="custom">Custom</option>
                  </select>
                </Field>
                <Field label="API Key">
                  <input
                    type="password"
                    value={settings.apiKey}
                    onChange={(e) => updateField("apiKey", e.target.value)}
                    placeholder={settings.provider === "google" ? "AIza..." : "sk-..."}
                    className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                  />
                </Field>
                <Field label="Model">
                  <input
                    value={settings.model}
                    onChange={(e) => updateField("model", e.target.value)}
                    placeholder="gpt-4o-mini"
                    className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                  />
                </Field>
                {(settings.provider === "openai-compatible" || settings.provider === "custom") && (
                  <Field label="Base URL (비워두면 OpenAI 기본)">
                    <input
                      value={settings.baseUrl}
                      onChange={(e) => updateField("baseUrl", e.target.value)}
                      placeholder="https://api.openai.com"
                      className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                    />
                  </Field>
                )}
              </>
            )}

            {/* ── 파라미터 ── */}
            {activeMenu === "params" && (
              <>
                <Field label={`Temperature: ${settings.temperature}`}>
                  <input
                    type="range"
                    min={0} max={2} step={0.05}
                    value={settings.temperature}
                    onChange={(e) => updateField("temperature", parseFloat(e.target.value))}
                    className="w-full"
                  />
                </Field>
                <Field label="Max Output Tokens">
                  <input
                    type="number"
                    value={settings.maxTokens}
                    onChange={(e) => updateField("maxTokens", parseInt(e.target.value) || 300)}
                    className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                  />
                </Field>
                <Field label="Max Context Tokens">
                  <input
                    type="number"
                    value={settings.maxContext}
                    onChange={(e) => updateField("maxContext", parseInt(e.target.value) || 8000)}
                    className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                  />
                </Field>
                <Field label={`Top P: ${settings.topP}`}>
                  <input
                    type="range"
                    min={0} max={1} step={0.05}
                    value={settings.topP}
                    onChange={(e) => updateField("topP", parseFloat(e.target.value))}
                    className="w-full"
                  />
                </Field>
                <Field label={`Top K: ${settings.topK}`}>
                  <input
                    type="number"
                    value={settings.topK}
                    onChange={(e) => updateField("topK", parseInt(e.target.value) || 0)}
                    className="w-full rounded-lg border border-anima-divider bg-anima-page-alt px-4 py-2 text-sm"
                  />
                </Field>
              </>
            )}

            {/* ── 프롬프트 ── */}
            {activeMenu === "prompt" && (
              <PromptEditor
                onMessage={(msg) => {
                  setMessage(msg)
                  setTimeout(() => setMessage(""), 3000)
                }}
              />
            )}

            {/* ── 장기기억 ── */}
            {activeMenu === "memory" && (
              <Placeholder label="장기기억 (HypaV3)" />
            )}

            {/* ── 번역 ── */}
            {activeMenu === "translation" && (
              <Placeholder label="번역" />
            )}

            {/* ── 백업/복원 ── */}
            {activeMenu === "backup" && (
              <Placeholder label="백업/복원" />
            )}
          </div>
        </div>
      </div>

      {/* 하단 — 저장 + 프리셋 */}
      <div className="flex items-center justify-between border-t border-anima-divider px-6 py-3">
        <button
          onClick={importPreset}
          className="rounded-lg border border-anima-divider px-4 py-2 text-sm text-anima-ink-muted hover:bg-anima-page-alt"
        >
          프리셋 Import (JSON)
        </button>
        <div className="flex items-center gap-3">
          {message && <span className="text-xs text-green-400">{message}</span>}
          <button
            onClick={saveSettings}
            disabled={saving}
            className="rounded-lg bg-anima-accent px-6 py-2 text-sm text-white disabled:opacity-50"
          >
            {saving ? "저장 중..." : "저장"}
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-anima-ink-faint">{label}</label>
      {children}
    </div>
  )
}

function Placeholder({ label }: { label: string }) {
  return (
    <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-anima-divider">
      <span className="text-sm text-anima-ink-faint">{label} — 추후 구현 예정</span>
    </div>
  )
}
