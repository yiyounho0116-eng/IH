import type { Lesson } from "../types";

/** Basic English units. Self-written content; explanations in easy Korean for beginners. */
export const BASIC_UNITS: Lesson[] = [
  {
    id: "basic-structure",
    kind: "unit",
    title: "기본 문장 구조",
    summary: "영어 문장은 '누가 + 한다 + 무엇을' 순서로 만듭니다.",
    questionTypes: ["self_intro", "description"],
    concept: {
      intro: "영어는 순서가 아주 중요한 언어입니다. 한국어는 '나는 커피를 마신다'처럼 동사가 맨 뒤에 오지만, 영어는 '나는 마신다 커피를'처럼 동사가 주어 바로 뒤에 옵니다.",
      points: [
        "기본 순서: 누가(주어) + 한다(동사) + 무엇을(목적어). 예) I + drink + coffee.",
        "'~이다, ~하다(상태)'는 be동사(am, is, are)를 씁니다. 예) I am busy. (나는 바쁘다)",
        "'~이 있다'는 There is(하나) / There are(여러 개)로 시작합니다.",
        "OPIc 답변의 대부분은 이 세 가지 틀만으로도 만들 수 있습니다.",
      ],
    },
    examples: [
      {
        en: "I live in Seoul.",
        ko: "저는 서울에 살아요.",
        words: [
          { word: "live", meaning: "살다" },
          { word: "in", meaning: "~에(장소 안)" },
        ],
        note: "누가(I) + 한다(live) + 어디에(in Seoul)",
      },
      {
        en: "I drink coffee every morning.",
        ko: "저는 매일 아침 커피를 마셔요.",
        words: [
          { word: "drink", meaning: "마시다" },
          { word: "every morning", meaning: "매일 아침" },
        ],
        note: "시간 표현(every morning)은 보통 문장 끝에 붙입니다.",
      },
      {
        en: "My apartment is small but cozy.",
        ko: "제 아파트는 작지만 아늑해요.",
        words: [
          { word: "apartment", meaning: "아파트" },
          { word: "cozy", meaning: "아늑한" },
        ],
        note: "주어(My apartment) + is + 상태(small)",
      },
      {
        en: "There is a big park near my house.",
        ko: "우리 집 근처에 큰 공원이 있어요.",
        words: [
          { word: "There is", meaning: "~이 있다(하나)" },
          { word: "near", meaning: "~근처에" },
        ],
        note: "여러 개면 There are two parks ...",
      },
    ],
    structure: [
      {
        en: "I drink coffee every morning.",
        ko: "저는 매일 아침 커피를 마셔요.",
        parts: [
          { text: "I", role: "누가 (주어)" },
          { text: "drink", role: "한다 (동사)" },
          { text: "coffee", role: "무엇을 (목적어)" },
          { text: "every morning", role: "언제" },
        ],
      },
      {
        en: "My apartment is small but cozy.",
        ko: "제 아파트는 작지만 아늑해요.",
        parts: [
          { text: "My apartment", role: "무엇이 (주어)" },
          { text: "is", role: "~이다 (be동사)" },
          { text: "small but cozy", role: "어떤 상태" },
        ],
        note: "I 다음엔 am, he/she/it 다음엔 is, you/we/they 다음엔 are를 씁니다.",
      },
      {
        en: "There are many cafes in my neighborhood.",
        ko: "우리 동네에는 카페가 많아요.",
        parts: [
          { text: "There are", role: "~이 있다 (여러 개)" },
          { text: "many cafes", role: "무엇이" },
          { text: "in my neighborhood", role: "어디에" },
        ],
      },
    ],
    readAloud: [
      { en: "I live in Seoul.", ko: "저는 서울에 살아요." },
      { en: "My apartment is small but cozy.", ko: "제 아파트는 작지만 아늑해요." },
      { en: "There is a big park near my house.", ko: "우리 집 근처에 큰 공원이 있어요." },
    ],
    blanks: [
      { sentence: "I ___ in an apartment.", answer: "live", ko: "저는 아파트에 살아요.", hint: "살다" },
      { sentence: "My room ___ very bright.", answer: "is", ko: "제 방은 아주 밝아요.", hint: "My room은 하나 → be동사" },
      { sentence: "There ___ two bedrooms in my house.", answer: "are", ko: "우리 집에는 침실이 두 개 있어요.", hint: "두 개(여러 개)" },
      { sentence: "I ___ tea every night.", answer: "drink", ko: "저는 매일 밤 차를 마셔요.", hint: "마시다" },
    ],
    speak: [
      { en: "I live with my family.", ko: "저는 가족과 함께 살아요." },
      { en: "My house is quiet.", ko: "우리 집은 조용해요." },
      { en: "There is a cafe near my office.", ko: "회사 근처에 카페가 하나 있어요." },
    ],
    task: {
      questionIds: ["home-d", "si-1"],
      guide: "배운 세 가지 틀(I + 동사, ~ is + 상태, There is/are)로 내가 사는 곳을 3~4문장으로 말해 보세요.",
      builder: {
        slots: [
          { id: "city", label: "사는 곳", placeholder: "Seoul" },
          { id: "home", label: "집 종류", placeholder: "an apartment" },
          { id: "adj", label: "집의 느낌", placeholder: "small but cozy" },
          { id: "near", label: "집 근처에 있는 것", placeholder: "a big park" },
        ],
        pattern: ["I live in {home} in {city}.", "My home is {adj}.", "There is {near} near my house."],
      },
    },
  },
  {
    id: "tenses",
    kind: "unit",
    title: "현재형 · 과거형 · 미래형",
    summary: "평소 습관은 현재형, 지난 일은 과거형, 계획은 미래형.",
    questionTypes: ["routine", "past_experience", "comparison"],
    concept: {
      intro: "OPIc에서 가장 많이 틀리는 부분이 시제입니다. 질문이 '보통(usually)'을 물으면 현재형, '~했던 경험(a time when, last)'을 물으면 과거형으로 답해야 합니다.",
      points: [
        "현재형: 평소에 하는 일. I go, I eat. 주어가 he/she/it이면 -s를 붙입니다. (She goes)",
        "과거형: 이미 끝난 일. 보통 동사 뒤에 -ed. (watch → watched). 불규칙: go → went, eat → ate, see → saw, have → had",
        "미래형: 계획이나 예정. will + 동사원형 또는 be going to + 동사원형.",
        "과거 경험 질문에서는 이야기 끝까지 과거형을 유지하는 것이 핵심입니다.",
      ],
    },
    examples: [
      { en: "I usually go jogging in the morning.", ko: "저는 보통 아침에 조깅을 해요.", words: [{ word: "usually", meaning: "보통" }, { word: "go jogging", meaning: "조깅하러 가다" }], note: "평소 습관 → 현재형 go" },
      { en: "Last weekend, I went to a cafe with my friend.", ko: "지난 주말에 친구와 카페에 갔어요.", words: [{ word: "last weekend", meaning: "지난 주말" }, { word: "went", meaning: "갔다 (go의 과거)" }], note: "지난 일 → 과거형 went" },
      { en: "We talked for three hours.", ko: "우리는 세 시간 동안 이야기했어요.", words: [{ word: "talked", meaning: "이야기했다" }, { word: "for three hours", meaning: "세 시간 동안" }] },
      { en: "Next month, I'm going to visit Busan.", ko: "다음 달에 부산에 갈 거예요.", words: [{ word: "next month", meaning: "다음 달" }, { word: "be going to", meaning: "~할 예정이다" }], note: "계획 → be going to" },
    ],
    structure: [
      {
        en: "I usually watch movies on weekends.",
        ko: "저는 보통 주말에 영화를 봐요.",
        parts: [
          { text: "I", role: "누가" },
          { text: "usually", role: "얼마나 자주" },
          { text: "watch", role: "현재형 동사" },
          { text: "movies", role: "무엇을" },
          { text: "on weekends", role: "언제" },
        ],
      },
      {
        en: "Last year, I watched a really scary movie.",
        ko: "작년에 정말 무서운 영화를 봤어요.",
        parts: [
          { text: "Last year,", role: "과거 시간 신호" },
          { text: "I", role: "누가" },
          { text: "watched", role: "과거형 동사 (-ed)" },
          { text: "a really scary movie", role: "무엇을" },
        ],
        note: "last, ago, yesterday가 보이면 과거형을 씁니다.",
      },
      {
        en: "I will watch the new movie this Friday.",
        ko: "이번 금요일에 새 영화를 볼 거예요.",
        parts: [
          { text: "I", role: "누가" },
          { text: "will watch", role: "미래 (will + 동사원형)" },
          { text: "the new movie", role: "무엇을" },
          { text: "this Friday", role: "언제" },
        ],
      },
    ],
    readAloud: [
      { en: "I usually go jogging in the morning.", ko: "저는 보통 아침에 조깅을 해요." },
      { en: "Last weekend, I went to a cafe with my friend.", ko: "지난 주말에 친구와 카페에 갔어요." },
      { en: "Next month, I'm going to visit Busan.", ko: "다음 달에 부산에 갈 거예요." },
    ],
    blanks: [
      { sentence: "Yesterday, I ___ to the park.", answer: "went", ko: "어제 공원에 갔어요.", hint: "go의 과거형" },
      { sentence: "She usually ___ coffee in the morning.", answer: "drinks", ko: "그녀는 보통 아침에 커피를 마셔요.", hint: "she + 현재형 → -s" },
      { sentence: "Two years ago, I ___ a bad cold.", answer: "had", ko: "2년 전에 심한 감기에 걸렸어요.", hint: "have의 과거형" },
      { sentence: "I ___ call you tomorrow.", answer: "will", accept: ["'ll"], ko: "내일 전화할게요.", hint: "미래" },
    ],
    speak: [
      { en: "I usually cook dinner at home.", ko: "저는 보통 집에서 저녁을 해 먹어요." },
      { en: "Last summer, I went to Jeju Island.", ko: "작년 여름에 제주도에 갔어요." },
      { en: "I'm going to study English tonight.", ko: "오늘 밤에 영어 공부를 할 거예요." },
    ],
    task: {
      questionIds: ["park-r", "park-p", "cafe-p"],
      guide: "먼저 평소 하는 일(현재형) 2문장, 그다음 지난번에 있었던 일(과거형) 2문장을 말해 보세요.",
      builder: {
        slots: [
          { id: "habit", label: "평소 하는 일", placeholder: "go to the park" },
          { id: "when", label: "언제", placeholder: "on weekends" },
          { id: "past", label: "지난번에 한 일 (과거형)", placeholder: "had a picnic with my family" },
        ],
        pattern: ["I usually {habit} {when}.", "Last weekend, I {past}.", "It was really fun."],
      },
    },
  },
  {
    id: "questions-negatives",
    kind: "unit",
    title: "의문문과 부정문",
    summary: "질문하기(Do you ~?)와 '~하지 않아요(don't)' 만들기. 롤플레이의 기본.",
    questionTypes: ["roleplay"],
    concept: {
      intro: "롤플레이 문제에서는 상대에게 3~4개의 질문을 해야 합니다. 그리고 내 생각을 말할 때 '~하지 않는다'도 자주 씁니다. 두 가지 모두 do와 be동사로 만듭니다.",
      points: [
        "일반 동사 질문: Do you + 동사? (현재) / Did you + 동사? (과거). 예) Do you have a room?",
        "be동사 질문: be동사를 앞으로. You are open. → Are you open?",
        "정보를 물을 때: What / When / Where / How much + do you ...? 예) What time do you close?",
        "부정문: don't / didn't + 동사, be동사 + not. 예) I don't like crowded places.",
        "공손하게 물을 때: Can I ...? / Could you ...? / Is it possible to ...?",
      ],
    },
    examples: [
      { en: "Do you have any rooms available this weekend?", ko: "이번 주말에 빈 방이 있나요?", words: [{ word: "available", meaning: "이용 가능한" }] },
      { en: "What time do you open?", ko: "몇 시에 문을 여나요?", words: [{ word: "What time", meaning: "몇 시에" }] },
      { en: "How much is it per night?", ko: "1박에 얼마인가요?", words: [{ word: "per night", meaning: "1박당" }] },
      { en: "I don't like crowded places.", ko: "저는 붐비는 곳을 좋아하지 않아요.", words: [{ word: "crowded", meaning: "붐비는" }], note: "don't + 동사원형" },
    ],
    structure: [
      {
        en: "Do you have a parking lot?",
        ko: "주차장이 있나요?",
        parts: [
          { text: "Do", role: "질문 신호" },
          { text: "you", role: "누가" },
          { text: "have", role: "동사원형" },
          { text: "a parking lot?", role: "무엇을" },
        ],
      },
      {
        en: "What time does the movie start?",
        ko: "영화가 몇 시에 시작하나요?",
        parts: [
          { text: "What time", role: "무엇을 묻나" },
          { text: "does", role: "질문 신호 (the movie → does)" },
          { text: "the movie", role: "무엇이" },
          { text: "start?", role: "동사원형" },
        ],
      },
      {
        en: "I didn't book a table.",
        ko: "테이블을 예약하지 않았어요.",
        parts: [
          { text: "I", role: "누가" },
          { text: "didn't", role: "과거 부정" },
          { text: "book", role: "동사원형" },
          { text: "a table", role: "무엇을" },
        ],
      },
    ],
    readAloud: [
      { en: "Do you have any rooms available this weekend?", ko: "이번 주말에 빈 방이 있나요?" },
      { en: "What time do you open?", ko: "몇 시에 문을 여나요?" },
      { en: "Could you tell me how to get there?", ko: "거기 가는 방법을 알려 주실 수 있나요?" },
    ],
    blanks: [
      { sentence: "___ you have Wi-Fi?", answer: "Do", ko: "와이파이 있나요?", hint: "현재형 질문" },
      { sentence: "Where ___ you go last weekend?", answer: "did", ko: "지난 주말에 어디 갔어요?", hint: "과거형 질문" },
      { sentence: "I ___ like spicy food.", answer: "don't", accept: ["do not"], ko: "저는 매운 음식을 좋아하지 않아요.", hint: "현재 부정" },
      { sentence: "___ the cafe open on Sundays?", answer: "Is", ko: "그 카페는 일요일에 여나요?", hint: "be동사 질문" },
    ],
    speak: [
      { en: "How much is the ticket?", ko: "표는 얼마예요?" },
      { en: "Can I bring my dog?", ko: "강아지를 데려가도 되나요?" },
      { en: "I didn't know that.", ko: "그건 몰랐어요." },
    ],
    task: {
      questionIds: ["rp-cafe-ask", "rp-travel-ask", "rp-interviewer"],
      guide: "인사 → 질문 3~4개 → 감사 인사 순서로 말해 보세요. 질문은 Do you ~? / What time ~? / How much ~?를 섞어 쓰세요.",
      builder: {
        slots: [
          { id: "q1", label: "질문 1", placeholder: "Do you have a meeting room" },
          { id: "q2", label: "질문 2", placeholder: "How much is it per hour" },
          { id: "q3", label: "질문 3", placeholder: "What time do you close" },
        ],
        pattern: ["Hi, I'm calling to ask a few questions.", "{q1}?", "{q2}?", "{q3}?", "Thank you so much for your help."],
      },
    },
  },
  {
    id: "connectors",
    kind: "unit",
    title: "접속사와 문장 연결",
    summary: "and, but, so, because, when으로 짧은 문장을 자연스럽게 잇기.",
    questionTypes: ["description", "routine", "past_experience"],
    concept: {
      intro: "짧은 문장만 나열하면 IM 수준에 머물기 쉽습니다. 문장을 이어 주는 말(접속사)을 쓰면 답변이 훨씬 자연스럽고 길어집니다.",
      points: [
        "and(그리고) · but(그런데, 하지만) · so(그래서)",
        "because(왜냐하면): 이유를 붙일 때. I like it because it's quiet.",
        "when(~할 때) · after(~한 후에) · before(~하기 전에)",
        "순서 말하기: First, ... Then, ... After that, ... Finally, ...",
        "한 문장에 접속사 하나면 충분합니다. 너무 길게 이으려고 하지 마세요.",
      ],
    },
    examples: [
      { en: "I like this cafe because it's quiet.", ko: "조용해서 이 카페를 좋아해요.", words: [{ word: "because", meaning: "왜냐하면, ~해서" }] },
      { en: "It was raining, so we stayed inside.", ko: "비가 와서 우리는 안에 있었어요.", words: [{ word: "so", meaning: "그래서" }, { word: "stayed inside", meaning: "안에 머물렀다" }] },
      { en: "When I get home, I take a shower first.", ko: "집에 오면 먼저 샤워를 해요.", words: [{ word: "When", meaning: "~할 때" }, { word: "take a shower", meaning: "샤워하다" }] },
      { en: "First, I check the weather. Then, I put on my running shoes.", ko: "먼저 날씨를 확인해요. 그다음 운동화를 신어요.", words: [{ word: "put on", meaning: "입다, 신다" }] },
    ],
    structure: [
      {
        en: "I like this cafe because the coffee is really good.",
        ko: "커피가 정말 맛있어서 이 카페를 좋아해요.",
        parts: [
          { text: "I like this cafe", role: "내 생각" },
          { text: "because", role: "이유 연결" },
          { text: "the coffee is really good", role: "이유" },
        ],
      },
      {
        en: "After I finish work, I usually go to the gym.",
        ko: "일이 끝나면 보통 헬스장에 가요.",
        parts: [
          { text: "After I finish work,", role: "언제 (~한 후에)" },
          { text: "I usually go to the gym", role: "하는 일" },
        ],
        note: "After/When으로 시작하면 중간에 쉼표(,)를 넣어 쉬어 갑니다.",
      },
    ],
    readAloud: [
      { en: "I like this cafe because it's quiet.", ko: "조용해서 이 카페를 좋아해요." },
      { en: "It was raining, so we stayed inside.", ko: "비가 와서 우리는 안에 있었어요." },
      { en: "When I get home, I take a shower first.", ko: "집에 오면 먼저 샤워를 해요." },
    ],
    blanks: [
      { sentence: "I was tired, ___ I went to bed early.", answer: "so", ko: "피곤해서 일찍 잤어요.", hint: "그래서" },
      { sentence: "I love summer ___ I can go swimming.", answer: "because", ko: "수영하러 갈 수 있어서 여름을 좋아해요.", hint: "왜냐하면" },
      { sentence: "The room is small, ___ it's very clean.", answer: "but", ko: "방은 작지만 아주 깨끗해요.", hint: "하지만" },
      { sentence: "___ I was young, I lived in Daegu.", answer: "When", ko: "어렸을 때 대구에 살았어요.", hint: "~할 때" },
    ],
    speak: [
      { en: "I go jogging because it helps me relax.", ko: "긴장을 푸는 데 도움이 돼서 조깅을 해요." },
      { en: "The park is big, but it's not crowded.", ko: "공원은 크지만 붐비지 않아요." },
      { en: "After dinner, I usually take a walk.", ko: "저녁을 먹고 나서 보통 산책을 해요." },
    ],
    task: {
      questionIds: ["jogging-r", "cafe-d", "cooking-r"],
      guide: "First / Then / After that / Finally 순서 표현과 because를 한 번 이상 써서 답해 보세요.",
      builder: {
        slots: [
          { id: "first", label: "먼저 하는 일", placeholder: "check the weather" },
          { id: "then", label: "그다음 하는 일", placeholder: "walk along the river" },
          { id: "reason", label: "좋아하는 이유", placeholder: "it helps me relax" },
        ],
        pattern: ["First, I {first}.", "Then, I {then}.", "I really like it because {reason}."],
      },
    },
  },
  {
    id: "expressing",
    kind: "unit",
    title: "빈도 · 감정 · 의견 표현",
    summary: "얼마나 자주(usually), 어떤 기분(I felt ~), 내 생각(I think ~) 말하기.",
    questionTypes: ["routine", "past_experience", "unexpected"],
    concept: {
      intro: "사실만 말하면 답변이 딱딱해집니다. '얼마나 자주', '그때 기분', '내 생각'을 한 문장씩 넣으면 IH에 필요한 '내 이야기'가 됩니다.",
      points: [
        "빈도: always(항상) > usually(보통) > often(자주) > sometimes(가끔) > rarely(거의 안). 동사 앞에 둡니다.",
        "횟수: once a week(일주일에 한 번), twice a month(한 달에 두 번), every day(매일)",
        "감정(과거): I felt + 형용사 / I was so + 형용사. 예) I was so excited.",
        "의견: I think ... / In my opinion, ... / Personally, I prefer ...",
        "감정 형용사: happy, excited, nervous, relieved(안심한), disappointed(실망한), embarrassed(창피한)",
      ],
    },
    examples: [
      { en: "I usually go to the gym three times a week.", ko: "저는 보통 일주일에 세 번 헬스장에 가요.", words: [{ word: "three times a week", meaning: "일주일에 세 번" }] },
      { en: "I sometimes eat out with my coworkers.", ko: "가끔 동료들과 외식해요.", words: [{ word: "eat out", meaning: "외식하다" }, { word: "coworkers", meaning: "직장 동료" }] },
      { en: "I was so nervous before the concert started.", ko: "콘서트가 시작하기 전에 너무 떨렸어요.", words: [{ word: "nervous", meaning: "긴장한, 떨리는" }] },
      { en: "I think public transportation in Korea is very convenient.", ko: "한국 대중교통은 아주 편리하다고 생각해요.", words: [{ word: "public transportation", meaning: "대중교통" }, { word: "convenient", meaning: "편리한" }] },
    ],
    structure: [
      {
        en: "I often listen to music on the subway.",
        ko: "저는 지하철에서 자주 음악을 들어요.",
        parts: [
          { text: "I", role: "누가" },
          { text: "often", role: "빈도 (동사 앞)" },
          { text: "listen to", role: "동사" },
          { text: "music", role: "무엇을" },
          { text: "on the subway", role: "어디서" },
        ],
      },
      {
        en: "When I got the result, I felt really relieved.",
        ko: "결과를 받았을 때 정말 안심이 됐어요.",
        parts: [
          { text: "When I got the result,", role: "그때 상황" },
          { text: "I felt", role: "감정 (과거)" },
          { text: "really relieved", role: "어떤 기분" },
        ],
      },
      {
        en: "Personally, I prefer walking to running.",
        ko: "개인적으로는 달리기보다 걷기가 좋아요.",
        parts: [
          { text: "Personally,", role: "의견 시작" },
          { text: "I prefer", role: "더 좋아하다" },
          { text: "walking to running", role: "A to B (B보다 A)" },
        ],
      },
    ],
    readAloud: [
      { en: "I usually go to the gym three times a week.", ko: "저는 보통 일주일에 세 번 헬스장에 가요." },
      { en: "I was so nervous before the concert started.", ko: "콘서트가 시작하기 전에 너무 떨렸어요." },
      { en: "I think public transportation in Korea is very convenient.", ko: "한국 대중교통은 아주 편리하다고 생각해요." },
    ],
    blanks: [
      { sentence: "I go hiking ___ a month.", answer: "once", ko: "한 달에 한 번 등산을 가요.", hint: "한 번" },
      { sentence: "I ___ so happy when I heard the news.", answer: "was", accept: ["felt"], ko: "그 소식을 들었을 때 너무 기뻤어요.", hint: "과거 감정" },
      { sentence: "I ___ that cafes are too expensive these days.", answer: "think", ko: "요즘 카페가 너무 비싸다고 생각해요.", hint: "생각하다" },
      { sentence: "I ___ skip breakfast.", answer: "rarely", accept: ["seldom", "hardly ever"], ko: "저는 아침을 거의 거르지 않아요.", hint: "거의 ~ 않다" },
    ],
    speak: [
      { en: "I often watch movies at home.", ko: "저는 집에서 자주 영화를 봐요." },
      { en: "I felt a little disappointed.", ko: "조금 실망했어요." },
      { en: "In my opinion, walking is the best exercise.", ko: "제 생각에는 걷기가 최고의 운동이에요." },
    ],
    task: {
      questionIds: ["ux-health-d", "music-r", "movies-p"],
      guide: "빈도 표현 1번, 감정 표현 1번, 의견 표현 1번을 꼭 넣어서 답해 보세요.",
      builder: {
        slots: [
          { id: "activity", label: "하는 활동", placeholder: "go for a walk" },
          { id: "freq", label: "빈도", placeholder: "three times a week" },
          { id: "feel", label: "할 때 기분", placeholder: "refreshed" },
          { id: "opinion", label: "내 생각", placeholder: "walking is good for my health" },
        ],
        pattern: ["I usually {activity} {freq}.", "When I do that, I feel {feel}.", "I think {opinion}."],
      },
    },
  },
];
