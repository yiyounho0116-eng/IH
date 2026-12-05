import { describe, expect, it } from "vitest";
import { buildMockTest } from "@/features/mock-test/build";
import { buildMockReport } from "@/features/mock-test/report";
import { finalizeEvaluation } from "@/features/evaluation/evaluate";
import { computeTextMetrics } from "@/features/evaluation/text-metrics";
import { modelEval } from "./fixtures";

describe("mock test set", () => {
  for (const difficulty of [1, 3, 5, 6]) {
    it(`builds 15 unique questions at difficulty ${difficulty}`, () => {
      for (let seed = 1; seed < 30; seed++) {
        const set = buildMockTest({ difficulty, surveyTopics: ["movies", "cafe", "park"], seed });
        expect(set).toHaveLength(15);
        expect(new Set(set.map((q) => q.id)).size).toBe(15);
        expect(set[0].type).toBe("self_intro");
        expect(set.filter((q) => q.type === "roleplay").length).toBeGreaterThanOrEqual(3);
      }
    });
  }
  it("uses the selected survey topics", () => {
    const set = buildMockTest({ difficulty: 4, surveyTopics: ["movies", "cafe"], seed: 7 });
    const topics = new Set(set.slice(1, 7).map((q) => q.topic));
    expect([...topics].every((t) => ["movies", "cafe"].includes(t))).toBe(true);
  });
  it("includes comparison at high difficulty", () => {
    const set = buildMockTest({ difficulty: 6, surveyTopics: ["home", "music"], seed: 3 });
    expect(set.slice(13).some((q) => q.type === "comparison" || q.type === "unexpected")).toBe(true);
  });
});

describe("mock report", () => {
  const t = "Last weekend I go to the park with my sister and we walk for two hours because the weather was nice and warm. ".repeat(3);
  const result = (total: number, tags: Array<"past_tense" | "short_answer">) =>
    finalizeEvaluation(
      modelEval({
        scores: { fluency: Math.round(total * 0.2), grammar: Math.round(total * 0.2), vocabulary: Math.round(total * 0.15), coherence: Math.round(total * 0.2), content_development: Math.round(total * 0.25) },
        weaknesses: tags.map((tag) => ({ tag, severity: "medium" as const, evidence: "", description: "" })),
        grammar_corrections: [{ original: "I go", corrected: "I went", explanation: "과거" }],
      }),
      { questionType: "past_experience", questionText: "q", transcript: t, durationSec: 60, speechMetrics: null, textMetrics: computeTextMetrics(t, 60), previousWeaknesses: [], targetGrade: "IH" },
    );

  it("aggregates averages, types, repeated errors, durations and weakest question", () => {
    const report = buildMockReport([
      { index: 0, answerId: "a", questionId: "si-1", questionType: "self_intro", questionText: "Q1", durationSec: 25, result: result(80, []), status: "evaluated" },
      { index: 1, answerId: "b", questionId: "home-p", questionType: "past_experience", questionText: "Q2", durationSec: 70, result: result(50, ["past_tense"]), status: "evaluated" },
      { index: 2, answerId: "c", questionId: "park-p", questionType: "past_experience", questionText: "Q3", durationSec: 130, result: result(60, ["past_tense"]), status: "evaluated" },
      { index: 3, answerId: null, questionId: "cafe-d", questionType: "description", questionText: "Q4", durationSec: null, result: null, status: "skipped" },
    ]);
    expect(report.answered).toBe(3);
    expect(report.evaluated).toBe(3);
    expect(report.average_score).toBe(Math.round((report.per_question[0].total! + report.per_question[1].total! + report.per_question[2].total!) / 3));
    expect(report.repeated_weaknesses[0]).toMatchObject({ tag: "past_tense", count: 2 });
    expect(report.weakest_question?.index).toBe(1);
    expect(report.duration_buckets.map((b) => b.count)).toEqual([1, 0, 1, 1]);
    expect(report.disclaimer).toContain("공식 시험");
    expect(report.recommendations.length).toBeGreaterThan(0);
  });

  it("handles a test with no evaluated answers", () => {
    const r = buildMockReport([{ index: 0, answerId: null, questionId: "si-1", questionType: "self_intro", questionText: "Q1", durationSec: null, result: null, status: "skipped" }]);
    expect(r.average_score).toBeNull();
    expect(r.weakest_question).toBeNull();
  });
});
