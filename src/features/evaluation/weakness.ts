/** Weakness tags tracked across evaluations. */
export const WEAKNESS_TAGS = [
  "past_tense",
  "present_tense",
  "weak_connectors",
  "vocab_repetition",
  "short_answer",
  "lack_of_detail",
  "off_topic",
  "filler_overuse",
] as const;
export type WeaknessTag = (typeof WEAKNESS_TAGS)[number];

export const WEAKNESS_META: Record<WeaknessTag, { label: string; practiceTypes: Array<"description" | "routine" | "past_experience" | "comparison" | "roleplay" | "unexpected">; drill: string }> = {
  past_tense: { label: "과거 시제 오류", practiceTypes: ["past_experience", "comparison"], drill: "과거 경험 질문에서 모든 동사를 과거형으로 말하기" },
  present_tense: { label: "현재 시제 오류", practiceTypes: ["routine", "description"], drill: "루틴 질문에서 3인칭 단수·현재형을 정확히 쓰기" },
  weak_connectors: { label: "문장 연결 부족", practiceTypes: ["comparison", "past_experience"], drill: "because, so, after that, on the other hand 를 3개 이상 넣기" },
  vocab_repetition: { label: "어휘 반복", practiceTypes: ["description", "unexpected"], drill: "같은 형용사를 두 번 쓰지 않고 다른 표현으로 바꾸기" },
  short_answer: { label: "짧은 답변", practiceTypes: ["description", "routine"], drill: "도입-세부 3가지-마무리 구조로 1분 이상 말하기" },
  lack_of_detail: { label: "구체적 경험 묘사 부족", practiceTypes: ["past_experience", "description"], drill: "언제·어디서·누구와·무엇을·느낌 5요소를 모두 넣기" },
  off_topic: { label: "질문과 관련 없는 답변", practiceTypes: ["roleplay", "unexpected"], drill: "첫 문장에서 질문의 핵심어를 그대로 받아 답하기" },
  filler_overuse: { label: "반복적인 필러워드", practiceTypes: ["routine", "description"], drill: "um/uh 대신 Let me think, Well 로 짧게 시간 벌기" },
};

export function isWeaknessTag(v: string): v is WeaknessTag {
  return (WEAKNESS_TAGS as readonly string[]).includes(v);
}
