import type { TextMetrics } from "./schema";

const FILLER_RE = /\b(um+|uh+|erm+|er|hmm+|ah+)\b/gi;

export function countFillers(text: string): number {
  return (text.match(FILLER_RE) ?? []).length;
}

export function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z']+/g) ?? []).filter((w) => w !== "'");
}

/** Deterministic metrics computed from the transcript and the recorded duration. */
export function computeTextMetrics(transcript: string, durationSec: number | null): TextMetrics {
  const w = words(transcript);
  const unique = new Set(w).size;
  const sentences = transcript.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length;
  return {
    word_count: w.length,
    unique_word_ratio: w.length ? Math.round((unique / w.length) * 100) / 100 : 0,
    sentence_count: sentences,
    words_per_minute: durationSec && durationSec >= 5 ? Math.round(w.length / (durationSec / 60)) : null,
    filler_count: countFillers(transcript),
  };
}
