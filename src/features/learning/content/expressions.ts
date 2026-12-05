import type { ExpressionCategory } from "../types";

/** Expression Bank. Self-written; each item has meaning, situation and an example. */
export const EXPRESSION_CATEGORIES: ExpressionCategory[] = [
  {
    id: "start",
    title: "답변 시작",
    description: "첫 문장을 바로 꺼낼 수 있게 해 주는 표현",
    items: [
      { id: "start-1", en: "Well, let me think.", ko: "음, 생각해 볼게요.", when: "질문을 듣고 잠깐 생각할 시간이 필요할 때", example: { en: "Well, let me think. I'd say my favorite place is the park.", ko: "음, 생각해 볼게요. 제가 제일 좋아하는 곳은 공원이에요." } },
      { id: "start-2", en: "I'd like to tell you about ~", ko: "~에 대해 말씀드릴게요", when: "묘사나 경험 이야기를 시작할 때", example: { en: "I'd like to tell you about my neighborhood.", ko: "우리 동네에 대해 말씀드릴게요." } },
      { id: "start-3", en: "That's a good question.", ko: "좋은 질문이네요.", when: "어려운 질문에 자연스럽게 시간을 벌 때", example: { en: "That's a good question. I've never really thought about it.", ko: "좋은 질문이네요. 그건 깊이 생각해 본 적이 없어요." } },
      { id: "start-4", en: "To be honest, ~", ko: "솔직히 말하면 ~", when: "내 솔직한 생각이나 상황을 말할 때", example: { en: "To be honest, I don't cook very often.", ko: "솔직히 말하면 저는 요리를 자주 하지 않아요." } },
      { id: "start-5", en: "Let me tell you about a time when ~", ko: "~했던 때에 대해 말씀드릴게요", when: "과거 경험 질문의 첫 문장", example: { en: "Let me tell you about a time when I got lost.", ko: "길을 잃었던 때에 대해 말씀드릴게요." } },
    ],
  },
  {
    id: "reason",
    title: "이유 설명",
    description: "왜 그런지 붙여서 답변을 길고 탄탄하게",
    items: [
      { id: "reason-1", en: "because ~", ko: "~이기 때문에", when: "가장 기본적인 이유 연결", example: { en: "I like this cafe because it's quiet.", ko: "조용해서 이 카페를 좋아해요." } },
      { id: "reason-2", en: "The main reason is that ~", ko: "가장 큰 이유는 ~예요", when: "이유를 강조하고 싶을 때", example: { en: "The main reason is that it's close to my house.", ko: "가장 큰 이유는 집에서 가깝다는 거예요." } },
      { id: "reason-3", en: "That's why ~", ko: "그래서 ~예요", when: "이유를 말한 뒤 결론을 낼 때", example: { en: "It's always crowded. That's why I go there early.", ko: "항상 붐벼요. 그래서 일찍 가요." } },
      { id: "reason-4", en: "since ~", ko: "~이니까", when: "because 대신 쓸 수 있는 이유 표현", example: { en: "Since I work from home, I go out for lunch.", ko: "재택근무를 하니까 점심은 밖에서 먹어요." } },
      { id: "reason-5", en: "It's because ~", ko: "그건 ~때문이에요", when: "앞에서 말한 것의 이유를 따로 덧붙일 때", example: { en: "I go jogging at night. It's because I'm busy in the morning.", ko: "밤에 조깅해요. 아침엔 바쁘기 때문이에요." } },
    ],
  },
  {
    id: "add",
    title: "추가 설명",
    description: "내용을 하나 더 붙여서 디테일 늘리기",
    items: [
      { id: "add-1", en: "Also, ~", ko: "또한 ~", when: "내용을 하나 더 추가할 때", example: { en: "Also, there's a small library in the park.", ko: "또 공원에는 작은 도서관도 있어요." } },
      { id: "add-2", en: "On top of that, ~", ko: "게다가 ~", when: "좋은(또는 나쁜) 점을 하나 더 강조할 때", example: { en: "It's cheap. On top of that, the food is great.", ko: "저렴해요. 게다가 음식도 훌륭해요." } },
      { id: "add-3", en: "For example, ~", ko: "예를 들면 ~", when: "구체적인 예를 들 때", example: { en: "For example, I often go there with my sister.", ko: "예를 들어 저는 자주 언니랑 거기 가요." } },
      { id: "add-4", en: "What I mean is ~", ko: "제 말은 ~라는 거예요", when: "방금 한 말을 쉽게 다시 설명할 때", example: { en: "What I mean is, it feels like a second home.", ko: "제 말은, 거기가 제2의 집 같다는 거예요." } },
      { id: "add-5", en: "Not only that, but ~", ko: "그뿐만 아니라 ~", when: "IH 느낌으로 내용을 확장할 때", example: { en: "Not only that, but the staff are really friendly.", ko: "그뿐만 아니라 직원들도 정말 친절해요." } },
    ],
  },
  {
    id: "feeling",
    title: "감정 표현",
    description: "그때의 기분을 넣어 이야기에 생기 더하기",
    items: [
      { id: "feeling-1", en: "I was so excited.", ko: "너무 신났어요.", when: "기대되거나 신났던 순간", example: { en: "I was so excited when I got the tickets.", ko: "표를 구했을 때 너무 신났어요." } },
      { id: "feeling-2", en: "I felt really relieved.", ko: "정말 안심이 됐어요.", when: "걱정하던 일이 잘 해결됐을 때", example: { en: "When I found my wallet, I felt really relieved.", ko: "지갑을 찾았을 때 정말 안심이 됐어요." } },
      { id: "feeling-3", en: "I was a little nervous.", ko: "조금 긴장했어요.", when: "처음 해 보는 일이나 발표 전", example: { en: "I was a little nervous before my first interview.", ko: "첫 면접 전에 조금 긴장했어요." } },
      { id: "feeling-4", en: "It was really disappointing.", ko: "정말 실망스러웠어요.", when: "기대만큼 좋지 않았을 때", example: { en: "The concert was canceled. It was really disappointing.", ko: "콘서트가 취소됐어요. 정말 실망스러웠어요." } },
      { id: "feeling-5", en: "I couldn't believe it.", ko: "믿을 수가 없었어요.", when: "깜짝 놀랐던 순간", example: { en: "I won first prize. I couldn't believe it.", ko: "1등을 했어요. 믿을 수가 없었어요." } },
    ],
  },
  {
    id: "memory",
    title: "과거 경험 회상",
    description: "옛날 이야기를 자연스럽게 꺼내고 이어 가기",
    items: [
      { id: "memory-1", en: "I remember when ~", ko: "~했던 게 기억나요", when: "기억을 꺼내며 이야기를 시작할 때", example: { en: "I remember when I first visited Jeju Island.", ko: "제주도에 처음 갔던 게 기억나요." } },
      { id: "memory-2", en: "It happened about ~ years ago.", ko: "그건 ~년 전쯤 일이에요.", when: "언제 일인지 말할 때", example: { en: "It happened about three years ago.", ko: "그건 3년 전쯤 일이에요." } },
      { id: "memory-3", en: "Back then, ~", ko: "그때는 ~", when: "과거 상황을 설명할 때", example: { en: "Back then, I didn't have a car.", ko: "그때는 차가 없었어요." } },
      { id: "memory-4", en: "I'll never forget ~", ko: "~을 절대 잊지 못할 거예요", when: "기억에 남는 이야기를 마무리할 때", example: { en: "I'll never forget that trip.", ko: "그 여행을 절대 잊지 못할 거예요." } },
      { id: "memory-5", en: "Since then, ~", ko: "그 이후로 ~", when: "경험 후에 달라진 점을 말할 때", example: { en: "Since then, I always carry an umbrella.", ko: "그 이후로 항상 우산을 들고 다녀요." } },
    ],
  },
  {
    id: "compare",
    title: "비교 표현",
    description: "예전과 지금, A와 B를 비교하기",
    items: [
      { id: "compare-1", en: "used to ~", ko: "예전에는 ~하곤 했어요", when: "지금은 안 하는 과거 습관", example: { en: "I used to play soccer every weekend.", ko: "예전엔 주말마다 축구를 하곤 했어요." } },
      { id: "compare-2", en: "much more ~ than before", ko: "예전보다 훨씬 더 ~한", when: "변화의 정도를 강조할 때", example: { en: "Cafes are much more expensive than before.", ko: "카페가 예전보다 훨씬 비싸졌어요." } },
      { id: "compare-3", en: "On the other hand, ~", ko: "반면에 ~", when: "반대되는 점을 말할 때", example: { en: "On the other hand, the service is faster now.", ko: "반면에 지금은 서비스가 더 빨라요." } },
      { id: "compare-4", en: "I prefer A to B.", ko: "B보다 A가 더 좋아요.", when: "선호를 비교할 때", example: { en: "I prefer tea to coffee.", ko: "커피보다 차가 더 좋아요." } },
      { id: "compare-5", en: "It's not as ~ as it used to be.", ko: "예전만큼 ~하지 않아요.", when: "예전보다 덜해졌을 때", example: { en: "My neighborhood is not as quiet as it used to be.", ko: "우리 동네는 예전만큼 조용하지 않아요." } },
    ],
  },
  {
    id: "closing",
    title: "자연스러운 마무리",
    description: "답변을 깔끔하게 끝내는 한 문장",
    items: [
      { id: "closing-1", en: "That's about it.", ko: "대략 이 정도예요.", when: "할 말을 다 했을 때 가볍게", example: { en: "So I usually spend my weekends like that. That's about it.", ko: "보통 주말을 그렇게 보내요. 대략 이 정도예요." } },
      { id: "closing-2", en: "That's why it's my favorite ~", ko: "그래서 그게 제가 제일 좋아하는 ~예요", when: "묘사 질문의 마무리", example: { en: "That's why it's my favorite place in my town.", ko: "그래서 거기가 우리 동네에서 제일 좋아하는 곳이에요." } },
      { id: "closing-3", en: "Overall, ~", ko: "전체적으로 ~", when: "전체 내용을 한 문장으로 정리할 때", example: { en: "Overall, it was a great experience.", ko: "전체적으로 정말 좋은 경험이었어요." } },
      { id: "closing-4", en: "I hope I can ~ again.", ko: "또 ~할 수 있으면 좋겠어요.", when: "경험 이야기 끝에 바람을 말할 때", example: { en: "I hope I can go there again someday.", ko: "언젠가 또 거기 갈 수 있으면 좋겠어요." } },
      { id: "closing-5", en: "Thank you for listening.", ko: "들어 주셔서 감사합니다.", when: "롤플레이나 긴 답변을 정중하게 끝낼 때", example: { en: "That's all I wanted to say. Thank you for listening.", ko: "하고 싶은 말은 여기까지예요. 들어 주셔서 감사합니다." } },
    ],
  },
  {
    id: "stuck",
    title: "말이 막혔을 때",
    description: "침묵 대신 쓸 수 있는 시간 벌기 표현",
    items: [
      { id: "stuck-1", en: "How can I put this?", ko: "이걸 어떻게 말해야 할까요?", when: "적당한 표현이 떠오르지 않을 때", example: { en: "It was... how can I put this? It was a little strange.", ko: "그건... 어떻게 말해야 할까요? 조금 이상했어요." } },
      { id: "stuck-2", en: "What's the word?", ko: "그 단어가 뭐더라?", when: "단어가 기억나지 않을 때", example: { en: "It's a kind of... what's the word? A food truck!", ko: "일종의... 그 단어가 뭐더라? 푸드 트럭이요!" } },
      { id: "stuck-3", en: "Let me see.", ko: "어디 보자.", when: "생각을 정리하는 동안", example: { en: "Let me see. I think it was in 2023.", ko: "어디 보자. 2023년이었던 것 같아요." } },
      { id: "stuck-4", en: "I mean, ~", ko: "제 말은 ~", when: "방금 말을 고쳐 말할 때", example: { en: "It was cold. I mean, it was freezing.", ko: "추웠어요. 제 말은, 얼어붙을 정도였어요." } },
      { id: "stuck-5", en: "I'm not sure, but ~", ko: "확실하진 않지만 ~", when: "잘 모르는 주제가 나왔을 때 피하지 않고 말하기", example: { en: "I'm not sure, but I think most people recycle.", ko: "확실하진 않지만 대부분 재활용하는 것 같아요." } },
    ],
  },
];
