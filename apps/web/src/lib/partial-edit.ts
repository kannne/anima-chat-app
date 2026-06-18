export interface RangeResult {
  start: number
  end: number
  matchedText: string
  confidence: number
  method: "exact" | "normalized"
}

/**
 * 원본 텍스트를 정규화하면서, 정규화된 각 문자가 원본의 어느 인덱스에 대응하는지 매핑 테이블을 만든다.
 *
 * 정규화 규칙:
 * - CRLF → LF
 * - 연속 공백/탭 → 단일 공백
 *
 * 반환: { normalized, indexMap }
 * - indexMap[i] = 정규화 문자열의 i번째 문자에 대응하는 원본 인덱스
 */
function normalizeWithMap(original: string): {
  normalized: string
  indexMap: number[]
} {
  const chars: string[] = []
  const indexMap: number[] = []
  let i = 0

  while (i < original.length) {
    if (original[i] === "\r" && original[i + 1] === "\n") {
      chars.push("\n")
      indexMap.push(i)
      i += 2
      continue
    }

    if (original[i] === " " || original[i] === "\t") {
      chars.push(" ")
      indexMap.push(i)
      i++
      while (i < original.length && (original[i] === " " || original[i] === "\t")) {
        i++
      }
      continue
    }

    chars.push(original[i])
    indexMap.push(i)
    i++
  }

  return { normalized: chars.join(""), indexMap }
}

function normalizeText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim()
}

/**
 * 원본 텍스트에서 선택된 텍스트의 위치를 찾는다.
 *
 * 1단계: 정확 매칭 (indexOf)
 * 2단계: 정규화 후 매칭 (공백 정리 + 인덱스 역매핑)
 */
export function findOriginalRange(
  originalText: string,
  selectedText: string,
): RangeResult | null {
  if (!originalText || !selectedText) return null

  // 1단계: 정확 매칭
  const exactIndex = originalText.indexOf(selectedText)
  if (exactIndex !== -1) {
    return {
      start: exactIndex,
      end: exactIndex + selectedText.length,
      matchedText: selectedText,
      confidence: 1,
      method: "exact",
    }
  }

  // 2단계: 정규화 후 매칭
  const normalizedSelected = normalizeText(selectedText)
  if (!normalizedSelected) return null

  const { normalized: normalizedOriginal, indexMap } = normalizeWithMap(originalText)

  const normIndex = normalizedOriginal.indexOf(normalizedSelected)
  if (normIndex === -1) return null

  const origStart = indexMap[normIndex]
  const normEndIndex = normIndex + normalizedSelected.length - 1
  const origEndChar = indexMap[normEndIndex]

  if (origStart === undefined || origEndChar === undefined) return null

  // origEndChar는 마지막 매칭 문자의 원본 시작 위치.
  // 해당 문자 "이후"까지를 end로 잡아야 하므로 +1.
  // 단, 원본에서 해당 위치가 CRLF의 \r이면 +2.
  let origEnd = origEndChar + 1
  if (
    originalText[origEndChar] === "\r" &&
    originalText[origEndChar + 1] === "\n"
  ) {
    origEnd = origEndChar + 2
  }

  const matchedText = originalText.slice(origStart, origEnd)

  return {
    start: origStart,
    end: origEnd,
    matchedText,
    confidence: 0.8,
    method: "normalized",
  }
}

/**
 * 원본 텍스트에서 range 부분을 newText로 교체한다.
 */
export function replaceRange(
  original: string,
  range: RangeResult,
  newText: string,
): string {
  return original.slice(0, range.start) + newText + original.slice(range.end)
}
