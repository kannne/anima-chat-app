"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"

interface PageNavigatorProps {
  direction: "left" | "right"
  disabled: boolean
  onClick: () => void
}

export function PageNavigator({ direction, disabled, onClick }: PageNavigatorProps) {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight

  return (
    <button
      type="button"
      onClick={() => {
        if (!disabled) onClick()
      }}
      disabled={disabled}
      className={`
        anima-ui flex w-12 shrink-0 items-center justify-center
        text-anima-ink-faint transition-all duration-200
        ${disabled
          ? "cursor-not-allowed opacity-10"
          : "cursor-pointer opacity-30 hover:opacity-100 hover:bg-anima-divider/50 active:scale-95"
        }
      `}
      aria-label={direction === "left" ? "이전 페이지" : "다음 페이지"}
    >
      <Icon className="h-6 w-6" />
    </button>
  )
}
