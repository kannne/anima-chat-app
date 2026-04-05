import type { ChatTurn, PageContent, PageDims } from "@/types/chat"

// ── 레이아웃 상수 ──
export const CONTENT_GAP = 20 // gap-5 = 1.25rem = 20px
export const PAGE_PADDING = 48 // 3rem = 48px (한 쪽)
export const NAV_WIDTH = 48 // w-12 = 3rem = 48px
export const GUTTER_WIDTH = 1 // 거터 1px

// 유저 블록 고정 오버헤드:
// Turn label(~16) + gap(20) + You label(~16) + gap(20) +
// divider(~16) + gap(20) + Character label(~16) + gap(20) = 144
const USER_BLOCK_OVERHEAD = 144

// 폴백 (측정 불가 시 고정 문단 수)
const FALLBACK_PER_PAGE = 7
const FALLBACK_FIRST_PAGE = 6

/** 어시스턴트 응답을 문단 단위로 분리 */
function splitParagraphs(content: string): string[] {
  return content
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
}

// ── 폴백 분할 (고정 문단 수) ──
export function splitFallback(turn: ChatTurn): PageContent[] {
  const paragraphs = splitParagraphs(turn.assistant.content)

  const pages: PageContent[] = []
  const first = paragraphs.slice(0, FALLBACK_FIRST_PAGE)
  if (first.length > 0) {
    pages.push({ userContent: turn.user.content, paragraphs: first })
  }
  for (let i = FALLBACK_FIRST_PAGE; i < paragraphs.length; i += FALLBACK_PER_PAGE) {
    pages.push({ paragraphs: paragraphs.slice(i, i + FALLBACK_PER_PAGE) })
  }
  if (pages.length === 0) {
    pages.push({ userContent: turn.user.content, paragraphs: [] })
  }
  return pages
}

// ── DOM 텍스트 높이 측정 ──
function measureTextHeight(mc: HTMLDivElement, text: string): number {
  const el = document.createElement("p")
  el.style.cssText =
    "font-size:1.1375rem;line-height:2.015rem;white-space:pre-wrap;margin:0;padding:0;"
  el.textContent = text
  mc.appendChild(el)
  const h = el.getBoundingClientRect().height
  mc.removeChild(el)
  return h
}

// ── 동적 분할 (뷰포트 높이 기반) ──
export function splitDynamic(
  turn: ChatTurn,
  dims: PageDims,
  mc: HTMLDivElement,
): PageContent[] {
  const available = dims.height - PAGE_PADDING * 2
  if (available <= 0) return splitFallback(turn)

  mc.style.width = `${dims.width}px`

  const paragraphs = splitParagraphs(turn.assistant.content)
  const heights = paragraphs.map((p) => measureTextHeight(mc, p))
  const userTextH = measureTextHeight(mc, turn.user.content)
  const userBlockH = userTextH + USER_BLOCK_OVERHEAD

  const pages: PageContent[] = []
  let idx = 0

  // 첫 페이지 (유저 메시지 포함)
  {
    let used = userBlockH
    const paras: string[] = []
    while (idx < paragraphs.length) {
      const needed = CONTENT_GAP + heights[idx]
      if (used + needed > available && paras.length > 0) break
      paras.push(paragraphs[idx])
      used += needed
      idx++
    }
    pages.push({ userContent: turn.user.content, paragraphs: paras })
  }

  // 나머지 페이지
  while (idx < paragraphs.length) {
    let used = 0
    const paras: string[] = []
    while (idx < paragraphs.length) {
      const gap = paras.length > 0 ? CONTENT_GAP : 0
      const needed = gap + heights[idx]
      if (used + needed > available && paras.length > 0) break
      paras.push(paragraphs[idx])
      used += needed
      idx++
    }
    pages.push({ paragraphs: paras })
  }

  if (pages.length === 0) {
    pages.push({ userContent: turn.user.content, paragraphs: [] })
  }

  return pages
}
