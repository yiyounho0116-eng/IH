import { describe, expect, it } from "vitest";
import { ALL_EXPRESSIONS, ALL_LESSONS, BASIC_UNITS, EXPRESSION_CATEGORIES, fillPattern, TEMPLATES, templatesForType } from "@/features/learning/catalog";
import { isBlankCorrect, matchWords } from "@/features/learning/match";
import { learningSummary, sentenceKey, type LearningItem } from "@/features/learning/progress";
import { cleanPersonalized, type Personalized } from "@/features/learning/personalize-schema";
import { getQuestion, QUESTION_TYPE_META } from "@/features/questions/data";

describe("learning content", () => {
  it("has the requested sections and sizes", () => {
    expect(BASIC_UNITS).toHaveLength(5);
    expect(TEMPLATES.map((t) => t.title)).toEqual(["장소 묘사", "일상 및 루틴", "취미와 활동", "과거 경험", "과거와 현재 비교", "문제 상황 및 해결", "롤플레이 (질문하기)", "의견 및 선호도"]);
    expect(EXPRESSION_CATEGORIES).toHaveLength(8);
    expect(ALL_EXPRESSIONS.length).toBeGreaterThanOrEqual(40);
  });

  it("every lesson is complete and points to real questions", () => {
    const ids = new Set<string>();
    for (const l of ALL_LESSONS) {
      expect(ids.has(l.id)).toBe(false);
      ids.add(l.id);
      expect(l.examples.length).toBeGreaterThan(0);
      expect(l.structure.length).toBeGreaterThan(0);
      expect(l.readAloud.length).toBeGreaterThan(0);
      expect(l.speak.length).toBeGreaterThan(0);
      for (const b of l.blanks) {
        expect(b.sentence.split("___")).toHaveLength(2);
        expect(isBlankCorrect(b.answer, b.answer, b.accept)).toBe(true);
      }
      for (const q of l.task.questionIds) expect(getQuestion(q), `${l.id} → ${q}`).toBeDefined();
      for (const t of l.questionTypes) expect(QUESTION_TYPE_META[t]).toBeDefined();
      if (l.task.builder) {
        const slotIds = new Set(l.task.builder.slots.map((s) => s.id));
        for (const line of l.task.builder.pattern) for (const m of line.matchAll(/\{(\w+)\}/g)) expect(slotIds.has(m[1]), `${l.id} slot ${m[1]}`).toBe(true);
      }
    }
    for (const t of TEMPLATES) {
      expect(t.concept.intent).toBeTruthy();
      expect(t.concept.order?.length).toBeGreaterThan(2);
      expect(t.keyExpressions?.length).toBeGreaterThan(0);
      expect(t.beginnerAnswer?.length).toBeGreaterThan(0);
      expect(t.ihAnswer?.length).toBeGreaterThan(0);
      expect(t.task.builder).toBeDefined();
    }
  });

  it("every practice type has at least one template", () => {
    for (const type of ["description", "routine", "past_experience", "comparison", "roleplay", "unexpected"] as const) {
      expect(templatesForType(type).length).toBeGreaterThan(0);
    }
  });
});

describe("helpers", () => {
  it("fills builder patterns and keeps empty slots visible", () => {
    const out = fillPattern(["I live in {city}.", "It's {adj}."], [{ id: "city", label: "사는 곳" }, { id: "adj", label: "느낌" }], { city: "Seoul" });
    expect(out).toBe("I live in Seoul. It's [느낌].");
  });

  it("matches recognised words in order, ignoring case and punctuation", () => {
    const r = matchWords("I usually go jogging in the morning.", "i usually go running in the morning");
    expect(r.words.map((w) => w.heard)).toEqual([true, true, true, false, true, true, true]);
    expect(r.ratio).toBeCloseTo(6 / 7);
    expect(matchWords("Hello there.", "").ratio).toBe(0);
  });

  it("accepts blank answers case-insensitively and with alternatives", () => {
    expect(isBlankCorrect(" Went ", "went")).toBe(true);
    expect(isBlankCorrect("do not", "don't", ["do not"])).toBe(true);
    expect(isBlankCorrect("", "went")).toBe(false);
    expect(isBlankCorrect("go", "went")).toBe(false);
  });

  it("sentence keys are stable and case-insensitive", () => {
    expect(sentenceKey("I live in Seoul.")).toBe(sentenceKey(" i live in seoul. "));
    expect(sentenceKey("I live in Seoul.")).not.toBe(sentenceKey("I live in Busan."));
  });
});

describe("learning progress", () => {
  const item = (p: Partial<LearningItem>): LearningItem => ({ kind: "unit", itemId: "", completed: false, memorized: false, needsReview: false, lastStep: 0, data: null, updatedAt: "2026-12-05T00:00:00Z", ...p });

  it("is zero with no records (no fake progress)", () => {
    const s = learningSummary([]);
    expect(s.basics.done + s.templates.done + s.expressions.done).toBe(0);
    expect(s.byType.every((t) => t.completed === 0)).toBe(true);
    expect(s.hasAny).toBe(false);
  });

  it("counts completed lessons, memorised expressions, review sentences and in-progress lessons", () => {
    const s = learningSummary([
      item({ kind: "unit", itemId: "tenses", completed: true }),
      item({ kind: "template", itemId: "tpl-past", completed: true }),
      item({ kind: "template", itemId: "tpl-place", lastStep: 4, updatedAt: "2026-12-05T02:00:00Z" }),
      item({ kind: "expression", itemId: "start-1", memorized: true }),
      item({ kind: "expression", itemId: "reason-1", needsReview: true }),
      item({ kind: "sentence", itemId: "s-1", needsReview: true, data: { en: "I live in Seoul.", ko: "서울에 살아요.", source: "기본" } }),
      item({ kind: "sentence", itemId: "s-2", needsReview: false, data: { en: "Removed.", ko: "", source: "" } }),
    ]);
    expect(s.basics.done).toBe(1);
    expect(s.templates.done).toBe(1);
    expect(s.expressions.done).toBe(1);
    expect(s.reviewSentences.map((r) => r.en)).toEqual(["I live in Seoul."]);
    expect(s.reviewExpressions.map((e) => e.id)).toEqual(["reason-1"]);
    expect(s.inProgress[0]).toMatchObject({ lesson: { id: "tpl-place" }, step: 4 });
    const past = s.byType.find((t) => t.type === "past_experience")!;
    expect(past.completed).toBeGreaterThanOrEqual(2); // tenses + tpl-past
  });
});

describe("personalized result cleanup", () => {
  it("drops unusable blanks and caps list sizes", () => {
    const p: Personalized = {
      sentences: Array.from({ length: 10 }, (_, i) => ({ en: `S${i}`, ko: "", words: [], grammar: "" })),
      natural_expressions: [],
      comparisons: [],
      blanks: [
        { sentence: "I ___ to the park.", answer: "went", ko: "", hint: "" },
        { sentence: "No blank here.", answer: "x", ko: "", hint: "" },
        { sentence: "Two ___ blanks ___.", answer: "x", ko: "", hint: "" },
        { sentence: "Empty ___ answer.", answer: " ", ko: "", hint: "" },
      ],
      facts_used: [],
      missing_info: [],
    };
    const c = cleanPersonalized(p);
    expect(c.sentences).toHaveLength(8);
    expect(c.blanks.map((b) => b.answer)).toEqual(["went"]);
  });
});
