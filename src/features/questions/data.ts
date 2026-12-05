/**
 * Practice question bank.
 * These are self-written practice questions modelled on common OPIc question types.
 * They are NOT official OPIc questions; the UI labels them as "연습용 자체 문항".
 */

export const QUESTION_TYPES = [
  "description",
  "routine",
  "past_experience",
  "comparison",
  "roleplay",
  "unexpected",
] as const;
export type PracticeType = (typeof QUESTION_TYPES)[number];
export type QuestionType = PracticeType | "self_intro";

export const QUESTION_TYPE_META: Record<QuestionType, { label: string; ko: string; description: string; tip: string }> = {
  self_intro: { label: "Self-introduction", ko: "자기소개", description: "시험 첫 문항. 자신을 소개합니다.", tip: "이름보다 생활·관심사 중심으로 1분 내외." },
  description: { label: "Description", ko: "묘사", description: "장소·사람·사물을 구체적으로 묘사합니다.", tip: "위치, 모습, 분위기, 내 느낌 순서로 현재 시제." },
  routine: { label: "Routine", ko: "루틴", description: "평소 습관과 하는 일을 설명합니다.", tip: "빈도 표현과 순서 연결어(first, after that)를 활용." },
  past_experience: { label: "Past Experience", ko: "과거 경험", description: "기억에 남는 경험을 이야기합니다.", tip: "언제·어디서·무슨 일·결과·느낌을 과거 시제로." },
  comparison: { label: "Comparison", ko: "비교", description: "과거와 현재, 두 대상을 비교합니다.", tip: "공통점보다 차이점, 이유와 예시를 함께." },
  roleplay: { label: "Role-play", ko: "롤플레이", description: "상황 속에서 질문하고 문제를 해결합니다.", tip: "인사 → 상황 설명 → 질문 3~4개 또는 대안 2개 → 마무리." },
  unexpected: { label: "Unexpected Questions", ko: "돌발 질문", description: "서베이에서 고르지 않은 주제에 답합니다.", tip: "모르는 주제도 내 경험과 연결해 말을 이어가기." },
};

export const SURVEY_TOPICS = [
  { id: "home", label: "집과 동네" },
  { id: "park", label: "공원 가기" },
  { id: "camping", label: "캠핑하기" },
  { id: "beach", label: "해변 가기" },
  { id: "music", label: "음악 감상하기" },
  { id: "bike", label: "자전거" },
  { id: "jogging", label: "조깅" },
  { id: "walking", label: "걷기" },
  { id: "hiking", label: "하이킹·트레킹" },
  { id: "no_exercise", label: "운동을 전혀 하지 않음", noQuestions: true },
  { id: "home_vacation", label: "집에서 보내는 휴가" },
  { id: "domestic_travel", label: "국내 여행" },
  { id: "overseas_travel", label: "해외 여행" },
  { id: "movies", label: "영화 보기" },
  { id: "cafe", label: "카페 가기" },
  { id: "cooking", label: "요리하기" },
] as const;

/**
 * The learner's own survey plan ("백수 전략": no job, not a student, lives with family).
 * Used by the one-click preset in Settings and the mock test.
 */
export const MY_SURVEY_PRESET = [
  "park", "camping", "beach", "music", "bike", "jogging", "walking", "hiking", "no_exercise", "home_vacation", "domestic_travel", "overseas_travel",
] as const;

export type SurveyTopicId = (typeof SURVEY_TOPICS)[number]["id"];

export const UNEXPECTED_TOPICS = [
  { id: "technology", label: "기술" },
  { id: "recycling", label: "재활용" },
  { id: "transportation", label: "교통" },
  { id: "health", label: "건강" },
  { id: "weather", label: "날씨·계절" },
  { id: "holidays", label: "명절·휴일" },
] as const;

export type Question = {
  id: string;
  type: QuestionType;
  topic: string;
  /** 1 = easier, 6 = harder; used by mock-test difficulty */
  level: number;
  text: string;
};

export const QUESTIONS: Question[] = [
  // Self-introduction
  { id: "si-1", type: "self_intro", topic: "self", level: 1, text: "Let's start the interview now. Tell me a little bit about yourself." },

  // home
  { id: "home-d", type: "description", topic: "home", level: 3, text: "Describe the place where you live. What does it look like? How many rooms does it have, and which room do you like the most? Give me as many details as possible." },
  { id: "home-r", type: "routine", topic: "home", level: 3, text: "What do you usually do at home on weekdays and on weekends? Walk me through a typical day at home." },
  { id: "home-p", type: "past_experience", topic: "home", level: 4, text: "Tell me about a time when something went wrong at your home, such as a broken appliance or a leak. What happened, and how did you deal with it?" },
  { id: "home-c", type: "comparison", topic: "home", level: 5, text: "Compare the home you lived in as a child with the home you live in now. What has changed, and which one do you prefer?" },

  // movies
  { id: "movies-d", type: "description", topic: "movies", level: 3, text: "You indicated that you like watching movies. Describe your favorite movie theater. Where is it, and what does it look like?" },
  { id: "movies-r", type: "routine", topic: "movies", level: 3, text: "What do you usually do before and after watching a movie? Who do you go with, and how do you choose a movie?" },
  { id: "movies-p", type: "past_experience", topic: "movies", level: 4, text: "Tell me about the most memorable movie you have ever seen. When did you see it, who were you with, and why was it so memorable?" },
  { id: "movies-c", type: "comparison", topic: "movies", level: 5, text: "How have movies or the way people watch movies changed compared to when you were younger?" },

  // music
  { id: "music-d", type: "description", topic: "music", level: 3, text: "What kind of music do you like? Tell me about your favorite singers or musicians and why you like them." },
  { id: "music-r", type: "routine", topic: "music", level: 3, text: "When and where do you usually listen to music? What devices do you use?" },
  { id: "music-p", type: "past_experience", topic: "music", level: 4, text: "Tell me about a live concert or performance you went to. What happened from the beginning to the end?" },

  // park
  { id: "park-d", type: "description", topic: "park", level: 3, text: "Describe a park you often go to. Where is it, and what can people do there?" },
  { id: "park-r", type: "routine", topic: "park", level: 3, text: "What do you usually do when you go to the park? Who do you go with, and how often do you go?" },
  { id: "park-p", type: "past_experience", topic: "park", level: 4, text: "Tell me about a memorable or unexpected thing that happened at a park. Describe the experience in detail." },

  // jogging
  { id: "jogging-d", type: "description", topic: "jogging", level: 3, text: "Describe the place where you usually go jogging or walking. Why do you like that place?" },
  { id: "jogging-r", type: "routine", topic: "jogging", level: 3, text: "Tell me about your jogging or walking routine. When do you go, how long do you exercise, and what do you do before and after?" },
  { id: "jogging-p", type: "past_experience", topic: "jogging", level: 4, text: "Tell me about a time you had a problem while jogging or walking, such as getting hurt or bad weather. What did you do?" },

  // cafe
  { id: "cafe-d", type: "description", topic: "cafe", level: 3, text: "Describe a cafe you like to go to. What does it look like, and what makes it special?" },
  { id: "cafe-r", type: "routine", topic: "cafe", level: 3, text: "What do you usually do at a cafe? What do you order, and how long do you usually stay?" },
  { id: "cafe-p", type: "past_experience", topic: "cafe", level: 4, text: "Tell me about a memorable experience you had at a cafe. What happened, and why do you remember it?" },
  { id: "cafe-c", type: "comparison", topic: "cafe", level: 5, text: "Compare cafes these days with cafes from several years ago. How have they changed?" },

  // domestic travel
  { id: "travel-d", type: "description", topic: "domestic_travel", level: 3, text: "Describe a place in your country that you like to travel to. What is it like, and what can people do there?" },
  { id: "travel-r", type: "routine", topic: "domestic_travel", level: 3, text: "How do you usually prepare for a trip? What do you pack, and how do you plan your schedule?" },
  { id: "travel-p", type: "past_experience", topic: "domestic_travel", level: 4, text: "Tell me about your most memorable domestic trip. Where did you go, who did you go with, and what happened?" },

  // cooking
  { id: "cooking-d", type: "description", topic: "cooking", level: 3, text: "What kind of food do you like to cook? Describe one dish you often make." },
  { id: "cooking-r", type: "routine", topic: "cooking", level: 3, text: "Walk me through how you usually cook a meal, from buying ingredients to cleaning up." },
  { id: "cooking-p", type: "past_experience", topic: "cooking", level: 4, text: "Tell me about a time when cooking did not go as planned. What went wrong, and how did it turn out?" },

  // Role-play sets (ask questions / solve a problem)
  // Background (no job, not a student, lives with family)
  { id: "home-family", type: "description", topic: "home", level: 3, text: "You indicated that you live in a house or an apartment with your family. Tell me about your family members and what each of you usually does at home." },

  // Camping
  { id: "camping-d", type: "description", topic: "camping", level: 3, text: "You indicated that you go camping. Describe a campsite you like to go to. Where is it, and what does it look like?" },
  { id: "camping-r", type: "routine", topic: "camping", level: 3, text: "How do you usually prepare for a camping trip? What do you pack, and what do you do once you arrive at the campsite?" },
  { id: "camping-p", type: "past_experience", topic: "camping", level: 4, text: "Tell me about a memorable camping trip. Where did you go, who were you with, and what happened?" },

  // Beach
  { id: "beach-d", type: "description", topic: "beach", level: 3, text: "You indicated that you like going to the beach. Describe a beach you often visit. What is it like there?" },
  { id: "beach-r", type: "routine", topic: "beach", level: 3, text: "What do you usually do when you go to the beach? Who do you go with, and how do you spend the day?" },
  { id: "beach-p", type: "past_experience", topic: "beach", level: 4, text: "Tell me about a special or unexpected experience you had at a beach. Describe what happened from beginning to end." },

  // Bike
  { id: "bike-d", type: "description", topic: "bike", level: 3, text: "You indicated that you ride a bike. Describe the place where you usually ride. Why do you like riding there?" },
  { id: "bike-r", type: "routine", topic: "bike", level: 3, text: "Tell me about your bike-riding routine. When do you ride, how long do you ride, and what do you do before and after?" },
  { id: "bike-p", type: "past_experience", topic: "bike", level: 4, text: "Tell me about a time you had a problem while riding your bike, such as a flat tire or bad weather. What happened, and what did you do?" },

  // Walking
  { id: "walking-d", type: "description", topic: "walking", level: 3, text: "You indicated that you go for walks. Describe a place where you like to walk. What can you see there?" },
  { id: "walking-r", type: "routine", topic: "walking", level: 3, text: "When and where do you usually go for a walk? Who do you walk with, and what do you do while you walk?" },
  { id: "walking-p", type: "past_experience", topic: "walking", level: 4, text: "Tell me about a memorable walk you took. When was it, where did you go, and why do you remember it?" },
  { id: "walking-c", type: "comparison", topic: "walking", level: 5, text: "How have your walking habits changed compared to a few years ago? What made you change them?" },

  // Hiking / trekking
  { id: "hiking-d", type: "description", topic: "hiking", level: 3, text: "You indicated that you go hiking or trekking. Describe a mountain or trail you like. What is it like?" },
  { id: "hiking-r", type: "routine", topic: "hiking", level: 3, text: "How do you usually get ready for a hike? What do you bring, and what do you do on the trail?" },
  { id: "hiking-p", type: "past_experience", topic: "hiking", level: 4, text: "Tell me about your most memorable hiking experience. Where did you go, and what happened during the hike?" },

  // Vacation at home
  { id: "homevac-d", type: "description", topic: "home_vacation", level: 3, text: "You indicated that you spend your vacations at home. Who do you usually spend that time with, and what do you like about staying home?" },
  { id: "homevac-r", type: "routine", topic: "home_vacation", level: 3, text: "What do you usually do when you have a vacation at home? Walk me through a typical vacation day." },
  { id: "homevac-p", type: "past_experience", topic: "home_vacation", level: 4, text: "Tell me about a memorable vacation you spent at home. What did you do, and why was it special?" },

  // Overseas travel
  { id: "overseas-d", type: "description", topic: "overseas_travel", level: 3, text: "You indicated that you travel abroad. Describe a country or city you have visited. What was it like?" },
  { id: "overseas-r", type: "routine", topic: "overseas_travel", level: 3, text: "How do you usually prepare for a trip abroad? What do you do before you leave?" },
  { id: "overseas-p", type: "past_experience", topic: "overseas_travel", level: 4, text: "Tell me about your most memorable trip abroad. Where did you go, who did you go with, and what happened?" },
  { id: "overseas-c", type: "comparison", topic: "overseas_travel", level: 5, text: "Compare your first trip abroad with your most recent one. What was different?" },

  { id: "rp-cafe-ask", type: "roleplay", topic: "cafe", level: 4, text: "I'd like to give you a situation and ask you to act it out. You want to rent a space at a cafe for a small meeting. Call the cafe and ask three or four questions to get the information you need." },
  { id: "rp-cafe-problem", type: "roleplay", topic: "cafe", level: 5, text: "I'm sorry, but there is a problem. When you arrive, the cafe says your reservation was not recorded. Explain the situation to the staff and offer two or three alternatives to solve the problem." },
  { id: "rp-movies-ask", type: "roleplay", topic: "movies", level: 4, text: "You want to see a movie with a friend this weekend. Call your friend and ask three or four questions to decide which movie to see and when to meet." },
  { id: "rp-movies-problem", type: "roleplay", topic: "movies", level: 5, text: "Unfortunately, you cannot go to the movie because something urgent came up. Call your friend, explain the situation, and suggest two or three alternatives." },
  { id: "rp-travel-ask", type: "roleplay", topic: "domestic_travel", level: 4, text: "You are planning a trip and want to book a hotel. Call the hotel and ask three or four questions about the room and the facilities." },
  { id: "rp-travel-problem", type: "roleplay", topic: "domestic_travel", level: 5, text: "When you check in, the hotel room is not what you booked. Explain the problem to the front desk and suggest two or three ways to solve it." },
  { id: "rp-interviewer", type: "roleplay", topic: "interviewer", level: 3, text: "I also like going to the park. Ask me three or four questions about the park I go to." },

  // Unexpected topics
  { id: "ux-tech-d", type: "unexpected", topic: "technology", level: 3, text: "What kind of technology do people in your country commonly use? Describe a device you use every day." },
  { id: "ux-tech-c", type: "unexpected", topic: "technology", level: 5, text: "How has technology changed the way people communicate compared to ten years ago? Give specific examples." },
  { id: "ux-recycling-d", type: "unexpected", topic: "recycling", level: 3, text: "Tell me about recycling in your country. What do people recycle, and how do they do it?" },
  { id: "ux-recycling-p", type: "unexpected", topic: "recycling", level: 4, text: "Have you ever had a problem with recycling, or seen someone not follow the rules? Tell me what happened." },
  { id: "ux-transport-d", type: "unexpected", topic: "transportation", level: 3, text: "Describe the public transportation in your city. How do people usually get around?" },
  { id: "ux-transport-p", type: "unexpected", topic: "transportation", level: 4, text: "Tell me about a time you had a problem while using public transportation." },
  { id: "ux-health-d", type: "unexpected", topic: "health", level: 3, text: "What do people in your country do to stay healthy? What do you do?" },
  { id: "ux-health-issue", type: "unexpected", topic: "health", level: 6, text: "What are some health issues people in your country worry about these days? Why do you think these issues have become important?" },
  { id: "ux-weather-d", type: "unexpected", topic: "weather", level: 3, text: "Describe the weather and seasons in your country. Which season do you like the most, and why?" },
  { id: "ux-weather-c", type: "unexpected", topic: "weather", level: 5, text: "How is the weather these days different from the weather when you were a child?" },
  { id: "ux-holiday-d", type: "unexpected", topic: "holidays", level: 3, text: "Tell me about a major holiday in your country. What do people usually do on that day?" },
  { id: "ux-holiday-p", type: "unexpected", topic: "holidays", level: 4, text: "Tell me about a memorable holiday you spent with your family or friends." },
];

const byId = new Map(QUESTIONS.map((q) => [q.id, q]));

export function getQuestion(id: string): Question | undefined {
  return byId.get(id);
}

export function questionsByType(type: QuestionType): Question[] {
  return QUESTIONS.filter((q) => q.type === type);
}

export function topicLabel(topic: string): string {
  return (
    SURVEY_TOPICS.find((t) => t.id === topic)?.label ??
    UNEXPECTED_TOPICS.find((t) => t.id === topic)?.label ??
    (topic === "self" ? "자기소개" : topic === "interviewer" ? "면접관에게 질문" : topic)
  );
}

export function isPracticeType(value: string): value is PracticeType {
  return (QUESTION_TYPES as readonly string[]).includes(value);
}
