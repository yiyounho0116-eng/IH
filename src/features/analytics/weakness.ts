import { WEAKNESS_META, WEAKNESS_TAGS, type WeaknessTag } from "@/features/evaluation/weakness";
import { QUESTIONS, type Question } from "@/features/questions/data";
import type { EvalRecord } from "./types";

/** Recent answers count more: weight halves every HALF_LIFE_DAYS. */
export const HALF_LIFE_DAYS = 7;
const SEVERITY_WEIGHT = { low: 0.5, medium: 1, high: 1.5 } as const;

export type WeaknessStat = {
  tag: WeaknessTag;
  label: string;
  count: number;
  weightedScore: number;
  lastSeen: string | null;
};

export function recencyWeight(createdAt: string, now: Date): number {
  const ageDays = Math.max(0, (now.getTime() - new Date(createdAt).getTime()) / 86_400_000);
  return Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
}

export function weaknessStats(records: EvalRecord[], now: Date = new Date()): WeaknessStat[] {
  const stats = new Map<WeaknessTag, WeaknessStat>();
  for (const tag of WEAKNESS_TAGS) {
    stats.set(tag, { tag, label: WEAKNESS_META[tag].label, count: 0, weightedScore: 0, lastSeen: null });
  }
  for (const r of records) {
    const w = recencyWeight(r.createdAt, now);
    const seen = new Set<WeaknessTag>();
    for (const wk of r.weaknesses) {
      if (seen.has(wk.tag)) continue; // count a tag once per answer
      seen.add(wk.tag);
      const s = stats.get(wk.tag)!;
      s.count += 1;
      s.weightedScore += w * SEVERITY_WEIGHT[wk.severity];
      if (!s.lastSeen || r.createdAt > s.lastSeen) s.lastSeen = r.createdAt;
    }
  }
  return [...stats.values()]
    .map((s) => ({ ...s, weightedScore: Math.round(s.weightedScore * 100) / 100 }))
    .sort((a, b) => b.weightedScore - a.weightedScore || b.count - a.count);
}

export function topWeaknesses(records: EvalRecord[], n = 3, now: Date = new Date()): WeaknessStat[] {
  return weaknessStats(records, now).filter((s) => s.count > 0).slice(0, n);
}

/**
 * Recommend questions that train the given weakness.
 * Prefers questions not answered recently; deterministic for a given day.
 */
export function recommendQuestions(
  tag: WeaknessTag | null,
  answeredAt: Map<string, string>,
  opts: { surveyTopics?: string[]; limit?: number; seed?: string } = {},
): Question[] {
  const limit = opts.limit ?? 3;
  const types = tag ? WEAKNESS_META[tag].practiceTypes : ["description", "past_experience"];
  let pool = QUESTIONS.filter((q) => (types as string[]).includes(q.type));
  if (opts.surveyTopics?.length) {
    const preferred = pool.filter((q) => opts.surveyTopics!.includes(q.topic) || q.type === "unexpected");
    if (preferred.length >= limit) pool = preferred;
  }
  const seed = opts.seed ?? "";
  const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return [...pool]
    .sort((a, b) => {
      const la = answeredAt.get(a.id) ?? "";
      const lb = answeredAt.get(b.id) ?? "";
      if (la !== lb) return la < lb ? -1 : 1; // never answered ("") first, then oldest
      return hash(seed + a.id) - hash(seed + b.id);
    })
    .slice(0, limit);
}

export type RetryOutcome = {
  answerId: string;
  originalAnswerId: string;
  questionId: string;
  createdAt: string;
  scoreDelta: number;
  resolved: WeaknessTag[];
  persisted: WeaknessTag[];
  appeared: WeaknessTag[];
};

/** Compare each retry with the answer it retried. */
export function retryOutcomes(records: EvalRecord[]): RetryOutcome[] {
  const byId = new Map(records.map((r) => [r.answerId, r]));
  const out: RetryOutcome[] = [];
  for (const r of records) {
    if (!r.retryOf) continue;
    const orig = byId.get(r.retryOf);
    if (!orig) continue;
    const before = new Set(orig.weaknesses.map((w) => w.tag));
    const after = new Set(r.weaknesses.map((w) => w.tag));
    out.push({
      answerId: r.answerId,
      originalAnswerId: orig.answerId,
      questionId: r.questionId,
      createdAt: r.createdAt,
      scoreDelta: r.total - orig.total,
      resolved: [...before].filter((t) => !after.has(t)),
      persisted: [...before].filter((t) => after.has(t)),
      appeared: [...after].filter((t) => !before.has(t)),
    });
  }
  return out.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
