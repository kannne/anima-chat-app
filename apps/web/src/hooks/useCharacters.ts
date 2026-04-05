"use client"

import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"
import type { Character } from "@anima/shared"

export function useCharacters() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const selected = characters.find((c) => c.id === selectedId) ?? null

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<Character[]>("/characters")
      setCharacters(data)
    } catch (e) {
      console.error("캐릭터 목록 로드 실패:", e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const select = useCallback((id: string | null) => {
    setSelectedId(id)
  }, [])

  return { characters, selected, selectedId, loading, select, refresh }
}
