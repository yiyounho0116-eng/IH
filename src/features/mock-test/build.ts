import { QUESTIONS, SURVEY_TOPICS, UNEXPECTED_TOPICS, type Question } from "@/features/questions/data";

export type MockQuestion = Pick<Question, "id" | "type" | "topic" | "text">;

export const MOCK_DIFFICULTY = [
  { level: 1, label: "1단계", hint: "짧고 쉬운 질문 위주" },
  { level: 2, label: "2단계", hint: "기본 묘사·루틴" },
  { level: 3, label: "3단계", hint: "묘사·루틴·경험 균형" },
  { level: 4, label: "4단계", hint: "IM~IH 목표, 경험·롤플레이 강화" },
  { level: 5, label: "5단계", hint: "IH 목표, 비교·문제 해결 포함" },
  { level: 6, label: "6단계", hint: "IH~AL 목표, 사회적 이슈 포함" },
] as const;

/** Simple seeded PRNG so a set can be rebuilt in tests. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10_000) / 10_000;
  };
}

function pick<T>(list: T[], rand: () => number): T | undefined {
  return list.length ? list[Math.floor(rand() * list.length)] : undefined;
}

/**
 * Builds a 15-question practice set modelled on the general flow of the OPIc
 * (self-introduction, survey topics, unexpected topics, role-play, advanced).
 * It is a practice structure, not the official test.
 */
export function buildMockTest(opts: { difficulty: number; surveyTopics: string[]; seed?: number }): MockQuestion[] {
  const rand = rng(opts.seed ?? Date.now());
  const difficulty = Math.min(6, Math.max(1, Math.round(opts.difficulty)));
  // Topics like "운동을 전혀 하지 않음" are survey choices that bring no questions.
  const validTopics = SURVEY_TOPICS.filter((t) => !("noQuestions" in t)).map((t) => t.id as string);
  let topics = opts.surveyTopics.filter((t) => validTopics.includes(t));
  if (topics.length < 2) topics = [...new Set([...topics, ...validTopics])].slice(0, Math.max(2, topics.length));
  topics = [...topics].sort(() => rand() - 0.5);

  const used = new Set<string>();
  const take = (q: Question | undefined) => {
    if (!q || used.has(q.id)) return null;
    used.add(q.id);
    return { id: q.id, type: q.type, topic: q.topic, text: q.text } satisfies MockQuestion;
  };
  const byTopicType = (topic: string, type: Question["type"]) => QUESTIONS.find((q) => q.topic === topic && q.type === type && !used.has(q.id));

  const set: Array<MockQuestion | null> = [];
  set.push(take(QUESTIONS.find((q) => q.type === "self_intro")));

  // Two survey-topic combos: description -> routine -> past experience
  for (const topic of topics.slice(0, 2)) {
    set.push(take(byTopicType(topic, "description")));
    set.push(take(byTopicType(topic, "routine")));
    set.push(take(byTopicType(topic, "past_experience")));
  }

  // Unexpected topic combo (3)
  const ux = pick([...UNEXPECTED_TOPICS], rand)!;
  const uxQs = QUESTIONS.filter((q) => q.type === "unexpected" && q.topic === ux.id && (difficulty >= 5 || q.level <= 4));
  for (const q of uxQs) set.push(take(q));
  while (set.filter(Boolean).length < 10) {
    set.push(take(pick(QUESTIONS.filter((q) => q.type === "unexpected" && !used.has(q.id) && (difficulty >= 5 || q.level <= 4)), rand)));
  }

  // Role-play (3): ask questions, problem solving, ask the interviewer
  const rpTopic = pick(["cafe", "movies", "domestic_travel"], rand)!;
  set.push(take(QUESTIONS.find((q) => q.id === `rp-${rpTopic === "domestic_travel" ? "travel" : rpTopic}-ask`)));
  set.push(take(QUESTIONS.find((q) => q.id === `rp-${rpTopic === "domestic_travel" ? "travel" : rpTopic}-problem`)));
  set.push(take(QUESTIONS.find((q) => q.id === "rp-interviewer")));

  // Final two: harder for higher difficulty
  if (difficulty >= 5) {
    set.push(take(pick(QUESTIONS.filter((q) => q.type === "comparison" && !used.has(q.id)), rand)));
    set.push(take(pick(QUESTIONS.filter((q) => q.level >= 5 && q.type === "unexpected" && !used.has(q.id)), rand) ?? pick(QUESTIONS.filter((q) => q.type === "comparison" && !used.has(q.id)), rand)));
  } else {
    const t = topics[2] ?? topics[0];
    set.push(take(byTopicType(t, "description") ?? pick(QUESTIONS.filter((q) => q.type === "description" && !used.has(q.id)), rand)));
    set.push(take(byTopicType(t, "past_experience") ?? pick(QUESTIONS.filter((q) => q.type === "past_experience" && !used.has(q.id)), rand)));
  }

  const result = set.filter((q): q is MockQuestion => q !== null);
  // Fill any gaps so the set is always 15 questions.
  while (result.length < 15) {
    const extra = take(pick(QUESTIONS.filter((q) => q.type !== "self_intro" && !used.has(q.id)), rand));
    if (extra) result.push(extra);
  }
  return result.slice(0, 15);
}
