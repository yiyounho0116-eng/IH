import { apiFetch } from "@/features/recording/upload";
import { sentenceKey } from "./progress";

export type ProgressPatch = {
  kind: "unit" | "template" | "expression" | "sentence";
  itemId: string;
  completed?: boolean;
  memorized?: boolean;
  needsReview?: boolean;
  lastStep?: number;
  sentence?: { en: string; ko: string; source: string };
};

export function saveProgress(patch: ProgressPatch) {
  return apiFetch<{ item: unknown }>("/api/learning/progress", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(patch),
  });
}

export function saveReviewSentence(en: string, ko: string, source: string, needsReview = true) {
  return saveProgress({ kind: "sentence", itemId: sentenceKey(en), needsReview, sentence: { en, ko, source } });
}
