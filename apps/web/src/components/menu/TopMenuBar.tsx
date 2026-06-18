"use client"

import { useState, useCallback } from "react"
import type { Character } from "@anima/shared"
import {
  User, ToggleLeft, BookOpen, Zap, Settings, Search, Database, HardDrive,
  Check, ChevronLeft, ChevronRight,
} from "lucide-react"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu"

const MOCK_TOGGLES = [
  { id: "1", label: "대사 많이", enabled: true },
  { id: "2", label: "매콤하게", enabled: true },
  { id: "3", label: "한국어", enabled: false },
]

const MOCK_LOREBOOKS = [
  { id: "1", name: "세계관 설정", enabled: true },
  { id: "2", name: "캐릭터 관계도", enabled: false },
  { id: "3", name: "지역 정보", enabled: true },
]

const menuBtnClass = "flex h-8 w-8 items-center justify-center rounded-md text-anima-ink-muted transition-colors hover:bg-anima-divider hover:text-anima-ink"
const turnNavBtnClass = "flex h-6 w-6 items-center justify-center rounded text-anima-ink-faint transition-colors hover:text-anima-ink disabled:opacity-20 disabled:cursor-not-allowed"

interface TopMenuBarProps {
  characters: Character[]
  selectedCharacterId: string | null
  onSelectCharacter: (id: string) => void
  currentTurnIndex: number
  totalTurns: number
  onGoToTurn: (index: number) => void
}

export function TopMenuBar({ characters, selectedCharacterId, onSelectCharacter, currentTurnIndex, totalTurns, onGoToTurn }: TopMenuBarProps) {
  const [hovered, setHovered] = useState(false)
  const [openCount, setOpenCount] = useState(0)

  const visible = hovered || openCount > 0

  const onMenuOpenChange = useCallback((open: boolean) => {
    setOpenCount((c) => c + (open ? 1 : -1))
  }, [])

  return (
    <div className="absolute top-0 left-0 right-0 z-50 flex justify-center">
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* 호버 감지 영역 */}
        <div className="h-3" />

        {/* 메뉴바 */}
        <div
          className={`
            transition-all duration-200
            ${visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1 pointer-events-none"}
          `}
        >
          <div className="flex items-center gap-1 rounded-xl border border-anima-divider/50 bg-anima-page/90 px-4 py-1.5 backdrop-blur-sm">
          {/* 캐릭터 */}
          <DropdownMenu onOpenChange={onMenuOpenChange}>
            <DropdownMenuTrigger className={menuBtnClass} title="캐릭터">
              <User className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="anima-ui min-w-[160px]">
              {characters.length === 0 ? (
                <DropdownMenuItem disabled className="text-sm text-anima-ink-faint justify-center">
                  캐릭터 없음
                </DropdownMenuItem>
              ) : (
                characters.map((char) => (
                  <DropdownMenuItem
                    key={char.id}
                    onClick={() => onSelectCharacter(char.id)}
                    className="gap-2 text-sm"
                  >
                    {char.id === selectedCharacterId ? <Check className="h-3 w-3" /> : <span className="w-3" />}
                    {char.name}
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="h-4 w-px bg-anima-divider" />

          {/* 토글 */}
          <DropdownMenu onOpenChange={onMenuOpenChange}>
            <DropdownMenuTrigger className={menuBtnClass} title="프롬프트 토글">
              <ToggleLeft className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="anima-ui min-w-[160px]">
              {MOCK_TOGGLES.map((toggle) => (
                <DropdownMenuCheckboxItem key={toggle.id} checked={toggle.enabled} className="text-sm">
                  {toggle.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* 로어북 */}
          <DropdownMenu onOpenChange={onMenuOpenChange}>
            <DropdownMenuTrigger className={menuBtnClass} title="로어북">
              <BookOpen className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="anima-ui min-w-[160px]">
              {MOCK_LOREBOOKS.map((lb) => (
                <DropdownMenuCheckboxItem key={lb.id} checked={lb.enabled} className="text-sm">
                  {lb.name}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="h-4 w-px bg-anima-divider" />

          {/* 틱톡 네비게이터 */}
          <div className="anima-ui flex items-center gap-0.5">
            <button
              type="button"
              className={turnNavBtnClass}
              disabled={currentTurnIndex <= 0}
              onClick={() => onGoToTurn(currentTurnIndex - 1)}
              title="이전 틱톡"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <DropdownMenu onOpenChange={onMenuOpenChange}>
              <DropdownMenuTrigger
                className="flex h-7 items-center gap-1 rounded px-2 text-[0.7rem] font-medium tracking-wider text-anima-ink-muted transition-colors hover:bg-anima-divider hover:text-anima-ink"
              >
                <span>{currentTurnIndex + 1}</span>
                <span className="text-anima-ink-faint">/</span>
                <span className="text-anima-ink-faint">{totalTurns}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="center" className="anima-ui max-h-[300px] min-w-[100px] overflow-y-auto">
                {Array.from({ length: totalTurns }, (_, i) => (
                  <DropdownMenuItem
                    key={i}
                    onClick={() => onGoToTurn(i)}
                    className={`text-sm justify-center ${i === currentTurnIndex ? "font-bold" : ""}`}
                  >
                    Turn {i + 1}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              className={turnNavBtnClass}
              disabled={currentTurnIndex >= totalTurns - 1}
              onClick={() => onGoToTurn(currentTurnIndex + 1)}
              title="다음 틱톡"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-4 w-px bg-anima-divider" />

          {/* 퀵메뉴 */}
          <DropdownMenu onOpenChange={onMenuOpenChange}>
            <DropdownMenuTrigger className={menuBtnClass} title="퀵메뉴">
              <Zap className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="anima-ui min-w-[160px]">
              <DropdownMenuItem className="gap-2 text-sm">
                <Search className="h-3.5 w-3.5" /> 검색
              </DropdownMenuItem>
              <DropdownMenuItem className="gap-2 text-sm">
                <Database className="h-3.5 w-3.5" /> 하이파 메모리
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="gap-2 text-sm">
                <HardDrive className="h-3.5 w-3.5" /> 백업
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="h-4 w-px bg-anima-divider" />

          {/* 설정 */}
          <a href="/settings" className={menuBtnClass} title="설정">
            <Settings className="h-4 w-4" />
          </a>
        </div>
      </div>
      </div>
    </div>
  )
}
