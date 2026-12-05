import { describe, expect, it } from "vitest";
import { MY_SURVEY_PRESET, QUESTIONS, SURVEY_TOPICS } from "@/features/questions/data";
import { buildMockTest } from "@/features/mock-test/build";
import { cleanScript, koreanRatio, scriptParagraphs, speakingSeconds } from "@/features/learning/script-schema";

describe("survey topics", () => {
  it("includes all 12 topics of the learner's survey plan", () => {
    const ids = SURVEY_TOPICS.map((t) => t.id as string);
    for (const id of MY_SURVEY_PRESET) expect(ids).toContain(id);
    expect(MY_SURVEY_PRESET).toHaveLength(12);
  });

  it("every topic with questions has description, routine and past experience questions", () => {
    for (const t of SURVEY_TOPICS) {
      if ("noQuestions" in t) continue;
      for (const type of ["description", "routine", "past_experience"] as const) {
        expect(QUESTIONS.some((q) => q.topic === t.id && q.type === type), `${t.id} ${type}`).toBe(true);
      }
    }
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
  });

  it("mock tests from the preset use only the learner's topics and skip 'no exercise'", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const set = buildMockTest({ difficulty: 4, surveyTopics: [...MY_SURVEY_PRESET], seed });
      expect(set).toHaveLength(15);
      expect(new Set(set.map((q) => q.id)).size).toBe(15);
      const surveyQs = set.slice(1, 7);
      for (const q of surveyQs) expect(MY_SURVEY_PRESET as readonly string[]).toContain(q.topic);
      expect(set.some((q) => q.topic === "no_exercise")).toBe(false);
    }
  });
});

describe("script helpers", () => {
  it("measures how much of the draft is Korean", () => {
    expect(koreanRatio("I like coffee.")).toBe(0);
    expect(koreanRatio("카페")).toBe(1);
    expect(koreanRatio("I like 카페")).toBeCloseTo(2 / 7);
    expect(koreanRatio("  ")).toBe(0);
  });

  it("drops empty sentences and caps lists", () => {
    const r = cleanScript({
      outline: [{ label: "Intro", ko: "" }, { label: "End", ko: "" }],
      script: [{ en: " ", ko: "", part: 0 }, ...Array.from({ length: 40 }, (_, i) => ({ en: `S${i}`, ko: "", part: i < 20 ? 0 : 9 }))],
      korean_parts: [],
      corrections: [],
      key_expressions: [],
      kept_facts: [],
      missing_info: [],
      tips: ["a", "b", "c", "d"],
    });
    expect(r.script).toHaveLength(30);
    expect(r.script[0].en).toBe("S0");
    expect(r.script[29].part).toBe(1);
    const paras = scriptParagraphs(r);
    expect(paras.map((p) => [p.label, p.sentences.length])).toEqual([["Intro", 20], ["End", 10]]);
    expect(r.tips).toHaveLength(3);
  });

  it("estimates speaking time and accepts old saved scripts", () => {
    expect(speakingSeconds(Array.from({ length: 240 }, () => "word").join(" "))).toEqual({ min: 100, max: 120 });
    const old = cleanScript({ script: [{ en: "Hi.", ko: "안녕" }], corrections: [], key_expressions: [], kept_facts: [], missing_info: [], tips: [] } as never);
    expect(old.outline).toEqual([]);
    expect(old.script[0].part).toBe(0);
    expect(scriptParagraphs(old)).toHaveLength(1);
  });
});
