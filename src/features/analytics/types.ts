import type { WeaknessTag } from "@/features/evaluation/weakness";
import type { ScoreKey } from "@/features/evaluation/schema";

/** One evaluated answer, flattened for analytics. Built only from real DB rows. */
export type EvalRecord = {
  answerId: string;
  createdAt: string;
  questionId: string;
  questionType: string;
  mode: "practice" | "mock";
  retryOf: string | null;
  durationSec: number | null;
  total: number;
  scores: Record<ScoreKey, number>;
  weaknesses: Array<{ tag: WeaknessTag; severity: "low" | "medium" | "high" }>;
};

/** Any recorded answer (evaluated or not), for study-volume stats. */
export type AnswerRecord = {
  id: string;
  createdAt: string;
  questionId: string;
  durationSec: number | null;
};
