import { describe, expect, it } from "vitest";
import { recommendQuestions, recencyWeight, retryOutcomes, topWeaknesses, weaknessStats } from "@/features/analytics/weakness";
import { bankCoverage, dailyScores, mostImproved, typeAverages, weeklyVolume } from "@/features/analytics/progress";
import { WEAKNESS_META } from "@/features/evaluation/weakness";
import { getQuestion } from "@/features/questions/data";
import { rec } from "./fixtures";

const NOW = new Date("2026-12-05T03:00:00Z"); // 12:00 KST

describe("weakness tracking", () => {
  it("weights recent answers more (half-life 7 days)", () => {
    expect(recencyWeight(NOW.toISOString(), NOW)).toBeCloseTo(1);
    expect(recencyWeight(new Date(NOW.getTime() - 7 * 864e5).toISOString(), NOW)).toBeCloseTo(0.5);
  });

  it("ranks a recent weakness above an older, more frequent one", () => {
    const old = (i: number) => new Date(NOW.getTime() - (30 + i) * 864e5).toISOString();
    const records = [
      rec({ answerId: "a1", createdAt: old(0), weaknesses: [{ tag: "short_answer", severity: "medium" }] }),
      rec({ answerId: "a2", createdAt: old(1), weaknesses: [{ tag: "short_answer", severity: "medium" }] }),
      rec({ answerId: "a3", createdAt: old(2), weaknesses: [{ tag: "short_answer", severity: "medium" }] }),
      rec({ answerId: "a4", createdAt: NOW.toISOString(), weaknesses: [{ tag: "past_tense", severity: "medium" }] }),
    ];
    const stats = weaknessStats(records, NOW);
    expect(stats[0].tag).toBe("past_tense");
    expect(stats.find((s) => s.tag === "short_answer")!.count).toBe(3);
  });

  it("counts a tag once per answer and returns nothing without data", () => {
    const r = rec({ answerId: "a", createdAt: NOW.toISOString(), weaknesses: [{ tag: "past_tense", severity: "low" }, { tag: "past_tense", severity: "high" }] });
    expect(weaknessStats([r], NOW).find((s) => s.tag === "past_tense")!.count).toBe(1);
    expect(topWeaknesses([], 3, NOW)).toEqual([]);
  });

  it("recommends questions that train the weakest tag, unanswered first", () => {
    const qs = recommendQuestions("past_tense", new Map([["home-p", NOW.toISOString()]]), { limit: 3, seed: "x" });
    expect(qs).toHaveLength(3);
    for (const q of qs) expect(WEAKNESS_META.past_tense.practiceTypes).toContain(q.type);
    expect(qs.map((q) => q.id)).not.toContain("home-p");
  });

  it("detects improvement on retries", () => {
    const orig = rec({ answerId: "o", createdAt: "2026-12-01T00:00:00Z", total: 55, weaknesses: [{ tag: "past_tense", severity: "high" }, { tag: "short_answer", severity: "medium" }] });
    const retry = rec({ answerId: "r", createdAt: "2026-12-02T00:00:00Z", retryOf: "o", total: 68, weaknesses: [{ tag: "short_answer", severity: "low" }, { tag: "vocab_repetition", severity: "low" }] });
    const [out] = retryOutcomes([orig, retry]);
    expect(out.resolved).toEqual(["past_tense"]);
    expect(out.persisted).toEqual(["short_answer"]);
    expect(out.appeared).toEqual(["vocab_repetition"]);
    expect(out.scoreDelta).toBe(13);
  });
});

describe("progress aggregates", () => {
  it("daily scores cover 7 KST days and leave empty days null", () => {
    const d = dailyScores([rec({ answerId: "a", createdAt: "2026-12-05T01:00:00Z", total: 70 }), rec({ answerId: "b", createdAt: "2026-12-05T02:00:00Z", total: 80 })], NOW);
    expect(d).toHaveLength(7);
    expect(d.at(-1)).toMatchObject({ day: "2026-12-05", average: 75, count: 2 });
    expect(d[0].average).toBeNull();
  });

  it("weekly volume sums real recording minutes", () => {
    const v = weeklyVolume([{ id: "1", createdAt: "2026-12-05T00:00:00Z", questionId: "home-d", durationSec: 90 }, { id: "2", createdAt: "2026-12-05T00:10:00Z", questionId: "home-r", durationSec: 30 }], NOW);
    expect(v.at(-1)).toMatchObject({ answers: 2, minutes: 2 });
  });

  it("type averages only include types with data", () => {
    const t = typeAverages([rec({ answerId: "a", createdAt: NOW.toISOString(), total: 50 }), rec({ answerId: "b", createdAt: NOW.toISOString(), questionType: "routine", total: 80 })]);
    expect(t.map((x) => x.type)).toEqual(["routine", "description"]);
  });

  it("most improved needs 4 records and compares older vs newer halves", () => {
    expect(mostImproved([rec({ answerId: "a", createdAt: NOW.toISOString() })])).toBeNull();
    const mk = (i: number, grammar: number) => rec({ answerId: String(i), createdAt: new Date(NOW.getTime() - (10 - i) * 864e5).toISOString(), scores: { fluency: 10, grammar, vocabulary: 8, coherence: 10, content_development: 12 } });
    const imp = mostImproved([mk(1, 8), mk(2, 8), mk(3, 16), mk(4, 16)]);
    expect(imp).toMatchObject({ key: "grammar", beforePct: 40, afterPct: 80, delta: 40 });
  });

  it("bank coverage counts distinct known questions", () => {
    const c = bankCoverage(["home-d", "home-d", "unknown"]);
    expect(c.done).toBe(1);
    expect(getQuestion("home-d")).toBeDefined();
  });
});
