"use client"

import { BookOpen } from "lucide-react"

export function EmptyState() {
  return (
    <div className="anima-page flex flex-1 flex-col items-center justify-center gap-4">
      <BookOpen className="h-12 w-12 text-anima-ink-faint/40" strokeWidth={1} />
      <div className="anima-ui text-center">
        <p className="text-sm text-anima-ink-faint">
          캐릭터를 선택하면 대화가 시작됩니다
        </p>
      </div>
    </div>
  )
}
