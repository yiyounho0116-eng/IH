import type { QuestionType } from "@/features/questions/data";

/** An English sentence with its Korean meaning and optional word notes. */
export type Sentence = {
  en: string;
  ko: string;
  words?: { word: string; meaning: string }[];
  /** Short easy-Korean note on grammar or usage. */
  note?: string;
};

/** One sentence broken into labelled parts (structure analysis step). */
export type Analysis = {
  en: string;
  ko: string;
  parts: { text: string; role: string }[];
  note?: string;
};

/** Fill-in-the-blank item. `sentence` contains exactly one "___". */
export type Blank = {
  sentence: string;
  answer: string;
  /** Other accepted answers (case-insensitive). */
  accept?: string[];
  ko: string;
  hint: string;
};

/** Slot for building the learner's own answer from a template. */
export type BuilderSlot = { id: string; label: string; placeholder: string };

export type Lesson = {
  id: string;
  kind: "unit" | "template";
  title: string;
  /** One-line description for list cards. */
  summary: string;
  /** Step 1: concept in easy Korean. */
  concept: {
    intro: string;
    points: string[];
    /** Templates only: what the question wants to hear. */
    intent?: string;
    /** Templates only: answer order. */
    order?: { step: string; desc: string }[];
  };
  /** Step 2: example sentences (for templates, the base template). */
  examples: Sentence[];
  /** Templates only: key words and expressions shown in step 2. */
  keyExpressions?: Sentence[];
  /** Step 3: structure analysis. */
  structure: Analysis[];
  /** Templates only: beginner vs IH answers (step 3). */
  beginnerAnswer?: Sentence[];
  ihAnswer?: Sentence[];
  /** Step 4: sentences to read aloud. */
  readAloud: Sentence[];
  /** Step 5. */
  blanks: Blank[];
  /** Step 6: see Korean, say English. */
  speak: Sentence[];
  /** Step 7: build and record an own answer. */
  task: {
    questionIds: string[];
    guide: string;
    builder?: { slots: BuilderSlot[]; pattern: string[] };
  };
  /** Question types this lesson prepares for (progress per type, Practice link). */
  questionTypes: QuestionType[];
};

export type ExpressionCategory = {
  id: string;
  title: string;
  description: string;
  items: Expression[];
};

export type Expression = {
  id: string;
  en: string;
  ko: string;
  when: string;
  example: Sentence;
};

export const LESSON_STEPS = [
  { id: "concept", label: "개념 설명" },
  { id: "examples", label: "예문 확인" },
  { id: "structure", label: "문장 구조 분석" },
  { id: "read", label: "따라 읽기" },
  { id: "blanks", label: "빈칸 채우기" },
  { id: "speak", label: "한국어 보고 말하기" },
  { id: "record", label: "직접 답변 녹음" },
  { id: "feedback", label: "AI 피드백" },
] as const;
