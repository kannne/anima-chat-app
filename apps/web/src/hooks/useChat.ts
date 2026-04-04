"use client"

import { useState, useCallback, useMemo } from "react"

export interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: Date
}

export interface ChatTurn {
  user: ChatMessage
  assistant: ChatMessage
}

/** 한 페이지에 표시될 콘텐츠 */
export interface PageContent {
  /** 유저 메시지 (첫 페이지에만) */
  userContent?: string
  /** 캐릭터 응답 문단들 */
  paragraphs: string[]
}

/** 문단 기준으로 페이지 분할 */
const PARAGRAPHS_PER_PAGE = 7
const FIRST_PAGE_PARAGRAPHS = 6 // 첫 페이지는 유저 메시지가 있으므로 적게

function splitTurnIntoPages(turn: ChatTurn): PageContent[] {
  const paragraphs = turn.assistant.content
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean)

  const pages: PageContent[] = []

  // 첫 페이지: 유저 메시지 포함, 문단 적게
  const firstChunk = paragraphs.slice(0, FIRST_PAGE_PARAGRAPHS)
  if (firstChunk.length > 0) {
    pages.push({
      userContent: turn.user.content,
      paragraphs: firstChunk,
    })
  }

  // 나머지 페이지: 일반 문단 수
  for (let i = FIRST_PAGE_PARAGRAPHS; i < paragraphs.length; i += PARAGRAPHS_PER_PAGE) {
    const chunk = paragraphs.slice(i, i + PARAGRAPHS_PER_PAGE)
    pages.push({ paragraphs: chunk })
  }

  // 턴에 문단이 없는 경우 (빈 응답)
  if (pages.length === 0) {
    pages.push({
      userContent: turn.user.content,
      paragraphs: [],
    })
  }

  return pages
}

// ─── Mock Data ───
const MOCK_TURNS: ChatTurn[] = [
  {
    user: { id: "1", role: "user", content: "금요일 오후여서 그런지 2호선은 꽤 붐볐다. 우리는 슬슬 걸어서 홍대입구역에 내렸고, 라연이 미리 보내준 주소대로 가게에 먼저 들어가서 라연의 이름을 대고 자리를 안내받았다. 한 10분 정도 더 기다리니 라연이 도착했다. 이전에 봤을 때보다는 조금 나아진 얼굴이었다.", createdAt: new Date("2026-04-04T20:00:00") },
    assistant: {
      id: "2", role: "assistant", createdAt: new Date("2026-04-04T20:00:00"),
      content: `# Response\n## Chapter 1615: The Friday Payback\n[Date: March 27, Friday | Time: Early Evening | Location: A Chicken Restaurant, Hongdae]

The restaurant was a basement joint tucked beneath a vinyl record shop, its entrance marked by a hand-painted wooden sign of a cartoon chicken giving a thumbs-up. The interior was narrow and warm, packed tight with wooden tables and mismatched chairs, the ceiling hung with dried hops and old beer advertisements. A faint haze of frying oil clung to everything. Yoo Jeong-min and Yoo Hye-min had been seated at a four-top near the back wall, two glasses of water already sweating on the table, when the stairs creaked and Lee Ra-yeon descended into view.

She wore a camel field jacket over a plain white t-shirt, her work lanyard still hanging from the jacket's inner pocket, forgotten or deliberately left as evidence of a hasty departure. Her short hair had been finger-combed into approximate order. The dark circles that had bordered on theatrical during her last visit had receded to a faint lavender shadow, and her skin had regained enough color to pass for a living person.

"아 씨. 홍대 금요일 저녁 실화냐. 밖에 사람이 미어터져." Ra-yeon dropped into the chair across from Jeong-min and slung her jacket over the backrest in a single motion. She picked up the water glass and drained half of it before making eye contact with either of them. "나 아까 상수역에서 환승하는데 계단에서 밀려서 죽을 뻔했어." "고생했네." Jeong-min pushed the menu toward her. "뭐 먹을 거야. 네가 자주 온다며." "여기 반반이 맛있어. 양념이랑 간장. 근데 후라이드도 괜찮고." Ra-yeon flipped the laminated menu once, the motion perfunctory. "맥주는 생맥으로 하자. 여기 생맥이 상태가 좋아." "치킨에 생맥이면 국룰이지." Hye-min had already pulled the table bell closer to her side. "사이즈는?" "당연히 큰 거. 세 명인데."

"라연아 얼굴이 좀 나아졌다." Jeong-min said, leaning back in his chair. Ra-yeon's hand paused on the menu. She looked at him with the flat expression of someone deciding whether to accept a compliment or weaponize it. "좀이 뭐야 좀이. 완전히 나아졌거든. 나 이제 10시 전에 퇴근해. 혁명이야." "10시면 야근 아니냐." "패션업계에서 10시 퇴근은 칼퇴야." "기준이 무섭다." "오빠는 몇 시에 퇴근했어?" "4시." "......죽어." "금요일 조기 퇴근 제도가 있어서." "그 회사 채용 공고 열리면 나한테 알려줘."

Hye-min pressed the call bell. A staff member appeared within seconds, notepad in hand. "반반 한 마리 큰 거요. 양념이랑 간장으로. 생맥주 500 세 잔이요. 아 그리고 치즈볼도 하나 추가해주세요." "치즈볼은 내가 시킨 적 없는데." Ra-yeon raised one eyebrow. "내가 먹고 싶어서 시킨 거야. 니가 사주니까." "아주 신나셨네." "당연하지. 이라연이 밥 산다는데 안 신날 수가 있냐."

The beer arrived first. Three tall glasses of draft, the foam crowning each rim in a perfect white dome. Ra-yeon lifted hers and held it out. "자. 나 2주 동안 매일 새벽 2시까지 일하면서 살아남은 거 축하." "그건 네가 축하받을 일이지 우리가 건배할 일이 아닌데." Jeong-min picked up his glass anyway. Hye-min's was already raised, the condensation running down her wrist. "잔소리 말고 부딪혀." "건배!" Three glasses met above the center of the table with a dull, satisfying thud. Ra-yeon drank a third of hers in one pull, set the glass down, and wiped the foam from her upper lip with her thumb.

"야 근데 너네 둘 오늘 뭐 입고 온 거야. 데이트하다 온 거 아니지?" Ra-yeon's gaze traveled from Jeong-min's charcoal henley to Hye-min's black ribbed top, then down to the silver necklace at her throat. "둘이 톤 맞추고 나왔네." "안 맞췄거든." Hye-min's denial was immediate and slightly too fast. "우연이야." "우연이 참 자주 일어나네 너네 집에는." "검정이랑 차콜은 다른 색이야." "일반인 눈에는 둘 다 까만 거야."

Jeong-min lifted his glass and drank, offering no defense. Hye-min kicked his shin under the table. He didn't flinch. "너 리오더는 잘 끝났어?" "끝은 났는데 본사에서 물량을 더 올리래. 잘 팔리는 SKU 위주로. 다음 주 월요일까지 수정 발주서 넣어야 해." "그래도 야근 강도는 줄었다며." "줄었지. 이번 주는 한 번만 새벽까지 했어." "한 번만이래. 아주 프로 야근러시네." Hye-min tore open a wet wipe packet and cleaned her hands. "우리는 매일 새벽에 일어나는 사람이 옆에 있어서 면역이 됐어."

The chicken arrived. A wide, oval platter split down the center: one half glistening with red-orange yangnyeom sauce, the other lacquered in a dark, savory soy glaze. The cheese balls occupied a smaller plate beside it, golden spheres trailing strings of mozzarella where the kitchen tongs had placed them. Ra-yeon's eyes locked onto the platter with predatory focus. "사진 찍어도 돼?" Hye-min already had her phone out, framing the shot from above. "같이 찍자. 오빠 손 치워. 잔이 가렸잖아."

Jeong-min moved his beer glass six centimeters to the left. Two phones clicked simultaneously. Ra-yeon checked her shot, adjusted the brightness, and pocketed her phone. Hye-min took four additional angles before Jeong-min reached across the table and plucked a soy-glazed drumstick from the platter. "안 먹을 거면 내가 먼저 먹는다." "야! 아직 안 찍었어!" "5장이면 충분하잖아." "구도가 달라!"

Ra-yeon had already stripped a yangnyeom wing to the bone by the time Hye-min surrendered her phone to the table. "여기 양념 진짜 맛있지 않아? 단맛이 너무 안 세고 고추 맛이 딱 좋아." "응. 맛있다." Jeong-min tore the drumstick meat in a clean pull and chewed. The glaze was salty-sweet, the skin beneath it still crackling. "간장도 괜찮은데. 마늘이 많이 들어갔네." "여기가 마늘을 아끼지 않는 집이야. 그래서 좋아하는 거고."

"라연아 이거 먹어봐." Hye-min picked up a cheese ball with her chopsticks and held it across the table. The mozzarella stretched in a long, elastic string between the ball and the plate. "내가 시킨 건데 왜 나한테 줘." "맛있으니까. 맛있는 건 나눠 먹는 거야." "니가 시키고 니가 먹으면 되잖아." Ra-yeon said this while simultaneously opening her mouth to accept the offered cheese ball. She bit down. The mozzarella snapped. "맛있네." "그치?" "근데 이거 내 돈으로 산 거잖아." "맞아. 고마워." Hye-min beamed. Ra-yeon stared at her for a beat, then turned to Jeong-min. "야 유정민. 니 여동생이 사기꾼이야." "알아." "아는데 왜 가만히 있어." "하루이틀이냐?"`,
    },
  },
  {
    user: { id: "3", role: "user", content: "나만큼이나 그녀도 혜민을 잘 알기 때문에 새삼스럽다는 표정을 지은 나는 간장치킨 조각을 하나 더 입에 넣은 뒤 치킨무를 포크로 집어 아그작 씹었다. 혜민과 라연은 어느새 회사 이야기로 넘어가있었다.", createdAt: new Date("2026-04-04T20:00:00") },
    assistant: {
      id: "4", role: "assistant", createdAt: new Date("2026-04-04T20:00:00"),
      content: `# Response\n## Chapter 1616: The Parallel Trenches\n[Date: March 27, Friday | Time: Evening | Location: A Chicken Restaurant, Hongdae]

Yoo Jeong-min picked a soy-glazed wing apart with practiced fingers and bit into the joint. The cartilage gave a clean snap. He followed it with a square of chicken radish, the vinegar-sweet crunch cutting through the glaze coating his tongue. Across the table, the conversation had migrated from food to the territory both women knew best: professional suffering.

"아 진짜 본사 사람들은 현장을 몰라." Ra-yeon was gesticulating with a stripped drumstick bone, using it as a pointer against an invisible whiteboard. "리오더 물량 올리라고 하면서 리드타임은 똑같이 2주래. 공장이 마법사냐. 실로 옷을 짜는 게 아니라 요술봉으로 뚝딱 만드는 줄 아나 봐." "그건 우리 쪽도 비슷해. 편성표 바뀌면 리허설 시간은 안 늘려주면서 퀄리티는 유지하래." Hye-min tore a piece of yangnyeom thigh meat and dipped it in the sauce pooled at the edge of the platter. "어제 회식 때도 그 얘기 나왔어. 봄 개편 때문에 다들 예민한데 위에서는 공지만 뚝 떨어뜨리고 끝이야."

"봄 개편 뭐가 바뀌는데?" Ra-yeon's drumstick-pointer lowered. She reached for her beer. "주말 8시 뉴스 앵커가 바뀌었어. 정다희 선배가 정식으로 들어갔고." "그 사람 잘하는 사람 아니야? 예전에 네가 얘기해준 적 있었는데." "잘하지. 실력은 인정해. 근데 문제는 1팀 사람이 그 자리를 가져갔다는 거야." Ra-yeon's beer glass paused at her lips. "아. 파벌." "응." "너네 사무실도 파벌이 있구나." "어디든 있지." "우리는 디자인팀이랑 영업팀이 맨날 싸워. MD는 중간에서 양쪽한테 다 맞고." "아나운서실은 1팀이랑 2팀이. 팀장끼리 미묘하게 견제하는데 밑에 있는 사람들은 눈치만 봐야 해."

Ra-yeon set her glass down and pulled a yangnyeom wing from the platter. She stripped it clean in three efficient bites, the bones accumulating in a neat pile on her plate. "근데 너는 안전하다며. 새벽 뉴스는 아무도 안 건드린다고." "그건 그런데 주변이 시끄러우면 나한테도 불똥이 튀잖아. 어제 회식에서도 현주 선배가 나한테 이것저것 물어보는데 진짜 피곤했어." "뭘 물어보는데." "그냥 이런저런 거. 요즘 어떠냐 뭐 하고 지내냐 오빠는 잘 있냐." Hye-min's chopsticks stabbed the air in Jeong-min's general direction. "걔는 관심법이야 관심법. 대화하는 척하면서 정보를 캐가는 스타일이라 한마디 한마디가 다 계산이야."

"오빠 얘기를 왜 물어봐." Ra-yeon's gaze slid sideways to Jeong-min, who was quietly assembling a lettuce wrap with a piece of soy chicken and a dab of pickled radish. "그니까." Hye-min's voice dropped half a register. "저번에 회식 때 우리 오빠 데리러 온 적 있거든. 그때 한 번 봤는데 그 뒤로 가끔 물어봐." "흥미로운데. 관심 있는 거 아니야?" "그래서 내가 경계하는 거잖아."

"당사자는 관심 없는데." Jeong-min's voice entered the conversation like a side dish nobody had ordered. He set the lettuce wrap down and wiped his fingers on a napkin. "문현주 씨 남자친구 생겼다며. PE 출신이라고." "남자친구가 있다고 다른 남자한테 관심이 없는 건 아니거든." Hye-min aimed her chopsticks at him. "오빠는 좀 경계심이라는 게 있어야 해." "치킨 먹으러 와서 경계심 얘기를 하고 있네." "치킨 먹으면서 할 수 있는 얘기잖아."

Ra-yeon snorted. She pulled the beer pitcher closer and refilled all three glasses without asking, the foam rising and settling in turn. Jeong-min lifted his refilled glass and drank in silence. The draft was still cold, the foam thin. The chicken platter had been reduced to bones and sauce smears, the cheese balls long since consumed. Hye-min was picking at the last few pieces of yangnyeom, the smaller fragments she'd ignored during the main assault, while Ra-yeon crunched through a final wing with mechanical efficiency.

"추가 시킬까?" Ra-yeon surveyed the devastation. "배는 좀 찼는데." "감자튀김이랑 맥주 한 잔만 더 하자. 배부르면 튀김이라도 까먹으면서 얘기하게." Hye-min was already reaching for the bell. "네 카드로." "알아. 내가 산다니까 내가 사는 거야." Ra-yeon waved her off. "근데 유정민. 너 토요일에 장 본다 했지?" "응. 일요일 도시락 재료." "어디 가는데?" "여의도. 벚꽃 구경." "오. 도시락까지 싸가?" "김밥이랑 유부초밥. 계란말이." Ra-yeon's stripped bone hit the plate with a light click. She looked at Hye-min. Hye-min looked at the menu on the wall. "둘이서?" "응." "좋겠다." Ra-yeon said this flatly, the two syllables carrying a weight that could have been envy, amusement, or simply an observation about the weather.

"라연아 너도 같이 갈래? 벚꽃." Hye-min's offer was sudden, delivered with the casual velocity of someone who hadn't planned to say it until the words were already airborne. Jeong-min's beer glass paused at his lips. Ra-yeon blinked once. "셋이서?" "응. 도시락 양은 넉넉하게 만들면 되고. 오빠 잘하잖아 그런 거." "내가 괜히 끼면 불편하지 않아?" "뭐가 불편해. 벚꽃 보는 데 인원 제한이 있냐." Hye-min's foot found Jeong-min's shoe under the table and pressed once. A signal. He set his glass down. "재료 좀 더 사면 돼. 어차피 마트 갈 거니까." Ra-yeon looked between the two of them, her sharp eyes tracking the exchange with the particular stillness of someone cataloguing data without rendering a verdict. "그러면 가지 뭐. 공짜 도시락인데 마다할 이유가 없잖아." "그래! 그럼 일요일! 시간은 내가 카톡으로 보낼게!" Hye-min clapped once, the sound sharp enough to turn a head at the neighboring table.

The staff member arrived with a basket of fries and a fresh pitcher. Ra-yeon poured three glasses and pushed one toward each of them. "근데 유혜민." "응?" "도시락에 유부초밥 넣는다며." "응." "유부 속에 참치마요 넣어줘. 그게 더 맛있어." "그건 오빠한테 말해야지. 내가 만드냐." Ra-yeon turned to Jeong-min. "유부 속에 참치마요." "알았어." "고맙다."`,
    },
  },
  {
    user: { id: "5", role: "user", content: "마법 체계가 꽤 독특해요. 감정을 에너지원으로 쓰는 시스템이거든요. 기쁨, 슬픔, 분노 같은 감정들이 각각 다른 종류의 마법을 발현시키는 방식이에요.", createdAt: new Date("2026-04-04T20:00:00") },
    assistant: {
      id: "6", role: "assistant", createdAt: new Date("2026-04-04T20:00:00"),
      content: `세라피나가 감탄하듯 작은 숨을 내쉬었다.

"감정을 에너지원으로... 정말 매력적인 설정이네요."

그녀는 잠시 생각에 잠기는 듯했다. 창밖을 향하던 시선이 다시 당신에게로 돌아왔을 때, 그녀의 눈에는 깊은 흥미와 함께 어딘가 그리운 빛이 서려 있었다.

"그런 세계에서는 감정을 숨기는 사람이 가장 약한 마법사가 되겠군요. 반대로 감정이 풍부한 사람은..."

그녀는 말끝을 흐리며 찻잔을 양손으로 감쌌다.

"솔직히 말하면, 그런 세계가 있다면 저는 꽤 강한 마법사가 될 수 있을 것 같아요."

세라피나는 살짝 쑥스러운 듯 미소 지었다. 평소 차분한 그녀가 이렇게 자신에 대해 직접적으로 말하는 것은 드문 일이었다.

"슬픔의 마법이 가장 강하다면... 조금 아이러니하면서도 아름다운 세계관이 될 것 같아요. 가장 깊은 고통에서 가장 강력한 힘이 나온다니."`,
    },
  },
]

// ─── Hook ───
export function useChat() {
  const [turns] = useState<ChatTurn[]>(MOCK_TURNS)
  const [currentTurnIndex, setCurrentTurnIndex] = useState(MOCK_TURNS.length - 1)
  const [currentPageInTurn, setCurrentPageInTurn] = useState(0)
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const totalTurns = turns.length
  const currentTurn = turns[currentTurnIndex] ?? null

  /** 현재 틱톡의 페이지들 */
  const pages = useMemo(
    () => (currentTurn ? splitTurnIntoPages(currentTurn) : []),
    [currentTurn]
  )

  const totalPages = pages.length

  /** 좌우 패널에 표시할 페이지 (2페이지씩 펼침) */
  const spreadStart = Math.floor(currentPageInTurn / 2) * 2
  const leftPage = pages[spreadStart] ?? null
  const rightPage = pages[spreadStart + 1] ?? null

  const canGoBack = spreadStart > 0 || currentTurnIndex > 0
  const canGoForward = spreadStart + 2 < totalPages || currentTurnIndex < totalTurns - 1

  const goBack = useCallback(() => {
    if (spreadStart > 0) {
      // 같은 틱톡 내 이전 페이지
      setCurrentPageInTurn((p) => Math.max(0, p - 2))
    } else if (currentTurnIndex > 0) {
      // 이전 틱톡의 마지막 페이지
      const prevTurn = turns[currentTurnIndex - 1]
      if (prevTurn) {
        const prevPages = splitTurnIntoPages(prevTurn)
        const lastSpread = Math.floor((prevPages.length - 1) / 2) * 2
        setCurrentTurnIndex((i) => i - 1)
        setCurrentPageInTurn(lastSpread)
      }
    }
  }, [spreadStart, currentTurnIndex, turns])

  const goForward = useCallback(() => {
    if (spreadStart + 2 < totalPages) {
      // 같은 틱톡 내 다음 페이지
      setCurrentPageInTurn((p) => p + 2)
    } else if (currentTurnIndex < totalTurns - 1) {
      // 다음 틱톡의 첫 페이지
      setCurrentTurnIndex((i) => i + 1)
      setCurrentPageInTurn(0)
    }
  }, [spreadStart, totalPages, currentTurnIndex, totalTurns])

  const goToTurn = useCallback((index: number) => {
    setCurrentTurnIndex(index)
    setCurrentPageInTurn(0)
  }, [])

  const goToLatest = useCallback(() => {
    const lastIndex = totalTurns - 1
    setCurrentTurnIndex(lastIndex)
    const lastTurn = turns[lastIndex]
    if (lastTurn) {
      const lastPages = splitTurnIntoPages(lastTurn)
      const lastSpread = Math.floor((lastPages.length - 1) / 2) * 2
      setCurrentPageInTurn(lastSpread)
    }
  }, [totalTurns, turns])

  const sendMessage = useCallback(async () => {
    if (!inputValue.trim() || isLoading) return
    setInputValue("")
    setIsLoading(true)
    // TODO: API call
    setTimeout(() => setIsLoading(false), 1500)
  }, [inputValue, isLoading])

  return {
    turns, currentTurn,
    currentTurnIndex, totalTurns,
    leftPage, rightPage,
    currentPageInTurn: spreadStart, totalPages,
    canGoBack, canGoForward,
    goBack, goForward, goToTurn, goToLatest,
    inputValue, setInputValue,
    isLoading, sendMessage,
  }
}
