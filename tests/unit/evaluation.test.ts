import { describe, expect, it } from "vitest";
import { clampScores, ModelEvaluationSchema, totalScore } from "@/features/evaluation/schema";
import { finalizeEvaluation } from "@/features/evaluation/evaluate";
import { computeTextMetrics, countFillers } from "@/features/evaluation/text-metrics";
import { buildUserPrompt, SYSTEM_PROMPT } from "@/features/evaluation/prompt";
import { modelEval } from "./fixtures";

const longAnswer =
  "Last summer I went to Busan with my two friends. We took the KTX early in the morning and arrived around ten. " +
  "First we visited Haeundae beach, and the weather was really hot, so we swam for a few hours. After that we ate fresh seafood at a small market. " +
  "In the evening it suddenly started to rain, so we ran into a cafe and talked for a long time. It was the most memorable trip because we laughed a lot.";

describe("score rules", () => {
  it("clamps each category to its max and recomputes the total", () => {
    const s = clampScores({ fluency: 25, grammar: -3, vocabulary: 15.6, coherence: 10, content_development: 30 });
    expect(s).toEqual({ fluency: 20, grammar: 0, vocabulary: 15, coherence: 10, content_development: 25 });
    expect(totalScore(s)).toBe(70);
  });

  it("schema rejects unknown weakness tags", () => {
    const bad = { ...modelEval(), weaknesses: [{ tag: "pronunciation", severity: "low", evidence: "", description: "" }] };
    expect(ModelEvaluationSchema.safeParse(bad).success).toBe(false);
    expect(ModelEvaluationSchema.safeParse(modelEval()).success).toBe(true);
  });
});

describe("finalizeEvaluation", () => {
  const base = {
    questionType: "past_experience" as const,
    questionText: "Tell me about a trip.",
    durationSec: 70,
    previousWeaknesses: [],
    targetGrade: "IH",
  };

  it("total_score is the server-side sum, not the model's", () => {
    const r = finalizeEvaluation(modelEval(), { ...base, transcript: longAnswer, speechMetrics: null, textMetrics: computeTextMetrics(longAnswer, 70) });
    expect(r.total_score).toBe(14 + 13 + 10 + 15 + 18);
    expect(r.disclaimer).toContain("공식 OPIc");
  });

  it("adds short_answer from measured word count", () => {
    const t = "I like my home. It is big.";
    const r = finalizeEvaluation(modelEval({ weaknesses: [] }), { ...base, transcript: t, speechMetrics: null, textMetrics: computeTextMetrics(t, 10) });
    expect(r.weaknesses.map((w) => w.tag)).toContain("short_answer");
  });

  it("does not duplicate a tag the model already gave", () => {
    const t = "I like my home.";
    const m = modelEval({ weaknesses: [{ tag: "short_answer", severity: "high", evidence: "", description: "" }] });
    const r = finalizeEvaluation(m, { ...base, transcript: t, speechMetrics: null, textMetrics: computeTextMetrics(t, 5) });
    expect(r.weaknesses.filter((w) => w.tag === "short_answer")).toHaveLength(1);
  });

  it("caps confidence at medium when no speech metrics exist", () => {
    const r = finalizeEvaluation(modelEval(), { ...base, transcript: longAnswer, speechMetrics: null, textMetrics: computeTextMetrics(longAnswer, 70) });
    expect(r.confidence.level).toBe("medium");
    expect(r.speech_metrics_used).toBe(false);
  });

  it("keeps high confidence when speech metrics exist", () => {
    const sm = { duration_sec: 70, speaking_time_sec: 55, silence_ratio: 0.21, long_pause_count: 1, longest_pause_sec: 2.3 };
    const r = finalizeEvaluation(modelEval(), { ...base, transcript: longAnswer, speechMetrics: sm, textMetrics: computeTextMetrics(longAnswer, 70) });
    expect(r.confidence.level).toBe("high");
  });

  it("flags filler overuse from the transcript", () => {
    const t = longAnswer + " um uh um uh um so yeah.";
    const r = finalizeEvaluation(modelEval({ weaknesses: [] }), { ...base, transcript: t, speechMetrics: null, textMetrics: computeTextMetrics(t, 70) });
    expect(r.weaknesses.map((w) => w.tag)).toContain("filler_overuse");
  });
});

describe("text metrics", () => {
  it("counts words, fillers and WPM", () => {
    const m = computeTextMetrics("Um I go to the park. Uh it is nice.", 30);
    expect(m.word_count).toBe(10);
    expect(m.filler_count).toBe(2);
    expect(m.words_per_minute).toBe(20);
    expect(countFillers("umbrella under")).toBe(0);
  });
  it("returns null WPM when duration is unknown", () => {
    expect(computeTextMetrics("hello there", null).words_per_minute).toBeNull();
  });
});

describe("prompt", () => {
  it("encodes the required evaluation principles", () => {
    expect(SYSTEM_PROMPT).toMatch(/Never invent experiences/);
    expect(SYSTEM_PROMPT).toMatch(/length alone/);
    expect(SYSTEM_PROMPT).toMatch(/speech_metrics is null, do NOT judge speaking rate/);
    expect(SYSTEM_PROMPT).toMatch(/not an official OPIc rating/);
    expect(SYSTEM_PROMPT).toMatch(/difficult or rare words/);
  });
  it("passes previous weaknesses and null speech metrics to the model", () => {
    const p = buildUserPrompt({
      questionType: "routine",
      questionText: "q",
      transcript: "t",
      durationSec: null,
      speechMetrics: null,
      textMetrics: computeTextMetrics("t", null),
      previousWeaknesses: ["past_tense"],
      targetGrade: "IH",
    });
    expect(p).toContain('"speech_metrics": null');
    expect(p).toContain("past_tense");
  });
});
