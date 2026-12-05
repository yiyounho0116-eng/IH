import { z } from "zod";
import { WEAKNESS_TAGS } from "./weakness";

export const EVAL_SCHEMA_VERSION = 1;

export const SCORE_MAX = {
  fluency: 20,
  grammar: 20,
  vocabulary: 15,
  coherence: 20,
  content_development: 25,
} as const;
export type ScoreKey = keyof typeof SCORE_MAX;
export const SCORE_KEYS = Object.keys(SCORE_MAX) as ScoreKey[];
export const SCORE_LABEL: Record<ScoreKey, string> = {
  fluency: "Fluency",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  coherence: "Coherence",
  content_development: "Content Development",
};

/**
 * Schema the model must follow (Structured Outputs, strict).
 * Ranges are enforced after parsing (clampScores) because strict JSON schema
 * support for numeric bounds varies by model.
 */
export const ModelEvaluationSchema = z.object({
  scores: z.object({
    fluency: z.number().int(),
    grammar: z.number().int(),
    vocabulary: z.number().int(),
    coherence: z.number().int(),
    content_development: z.number().int(),
  }),
  score_rationale: z.object({
    fluency: z.string(),
    grammar: z.string(),
    vocabulary: z.string(),
    coherence: z.string(),
    content_development: z.string(),
  }),
  relevance: z.object({ on_topic: z.boolean(), comment: z.string() }),
  tense_analysis: z.object({
    expected_tense: z.enum(["past", "present", "mixed"]),
    past_tense_errors: z.number().int(),
    present_tense_errors: z.number().int(),
    comment: z.string(),
  }),
  lexical_analysis: z.object({
    repeated_expressions: z.array(z.object({ expression: z.string(), count: z.number().int() })),
    diversity_comment: z.string(),
  }),
  filler_analysis: z.object({
    fillers: z.array(z.object({ word: z.string(), count: z.number().int() })),
    comment: z.string(),
  }),
  flow_analysis: z.string(),
  detail_analysis: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(
    z.object({
      tag: z.enum(WEAKNESS_TAGS),
      severity: z.enum(["low", "medium", "high"]),
      evidence: z.string(),
      description: z.string(),
    }),
  ),
  grammar_corrections: z.array(z.object({ original: z.string(), corrected: z.string(), explanation: z.string() })),
  natural_expressions: z.array(z.object({ original: z.string(), natural: z.string(), explanation: z.string() })),
  content_improvements: z.array(z.string()),
  ih_gap: z.array(z.string()),
  improved_answer: z.string(),
  retry_missions: z.array(z.string()),
  confidence: z.object({ level: z.enum(["low", "medium", "high"]), reason: z.string() }),
});
export type ModelEvaluation = z.infer<typeof ModelEvaluationSchema>;

/** Stored evaluation result = model output + server-computed fields. */
export type EvaluationResult = ModelEvaluation & {
  schema_version: number;
  total_score: number;
  speech_metrics_used: boolean;
  text_metrics: TextMetrics;
  disclaimer: string;
};

export type TextMetrics = {
  word_count: number;
  unique_word_ratio: number;
  sentence_count: number;
  words_per_minute: number | null;
  filler_count: number;
};

export const DISCLAIMER =
  "이 점수는 학습용 AI 추정치이며 공식 OPIc 평가 결과나 등급이 아닙니다.";

export function clampScores(scores: ModelEvaluation["scores"]): ModelEvaluation["scores"] {
  const out = { ...scores };
  for (const key of SCORE_KEYS) {
    const v = Math.round(Number(out[key]) || 0);
    out[key] = Math.min(SCORE_MAX[key], Math.max(0, v));
  }
  return out;
}

export function totalScore(scores: ModelEvaluation["scores"]): number {
  return SCORE_KEYS.reduce((sum, k) => sum + scores[k], 0);
}
