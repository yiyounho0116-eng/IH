import { SCORE_KEYS, SCORE_LABEL, SCORE_MAX, type ScoreKey } from "@/features/evaluation/schema";
import { QUESTION_TYPE_META, QUESTIONS, type QuestionType } from "@/features/questions/data";
import { toDateKey } from "@/lib/utils";
import type { AnswerRecord, EvalRecord } from "./types";

export function lastNDays(n: number, now: Date = new Date()): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) days.push(toDateKey(new Date(now.getTime() - i * 86_400_000)));
  return days;
}

export function shortDay(key: string): string {
  return `${Number(key.slice(5, 7))}/${Number(key.slice(8, 10))}`;
}

/** Average total score per day for the last 7 days (null when no evaluation that day). */
export function dailyScores(records: EvalRecord[], now: Date = new Date()) {
  return lastNDays(7, now).map((day) => {
    const list = records.filter((r) => toDateKey(r.createdAt) === day);
    return {
      day,
      label: shortDay(day),
      average: list.length ? Math.round(list.reduce((s, r) => s + r.total, 0) / list.length) : null,
      count: list.length,
    };
  });
}

/** Answers recorded and minutes spoken per day for the last 7 days. */
export function weeklyVolume(answers: AnswerRecord[], now: Date = new Date()) {
  return lastNDays(7, now).map((day) => {
    const list = answers.filter((a) => toDateKey(a.createdAt) === day);
    const seconds = list.reduce((s, a) => s + (a.durationSec ?? 0), 0);
    return { day, label: shortDay(day), answers: list.length, minutes: Math.round((seconds / 60) * 10) / 10 };
  });
}

export function minutesOn(answers: AnswerRecord[], day: string): number {
  const seconds = answers.filter((a) => toDateKey(a.createdAt) === day).reduce((s, a) => s + (a.durationSec ?? 0), 0);
  return Math.round((seconds / 60) * 10) / 10;
}

/** Average total score by question type, only for types with data. */
export function typeAverages(records: EvalRecord[]) {
  const groups = new Map<string, number[]>();
  for (const r of records) groups.set(r.questionType, [...(groups.get(r.questionType) ?? []), r.total]);
  return [...groups.entries()]
    .map(([type, totals]) => ({
      type,
      label: QUESTION_TYPE_META[type as QuestionType]?.label ?? type,
      average: Math.round(totals.reduce((a, b) => a + b, 0) / totals.length),
      count: totals.length,
    }))
    .sort((a, b) => b.average - a.average);
}

/** Average of each score category as % of its max. */
export function categoryAverages(records: EvalRecord[]) {
  return SCORE_KEYS.map((key) => ({
    key,
    label: SCORE_LABEL[key],
    percent: records.length
      ? Math.round((records.reduce((s, r) => s + r.scores[key], 0) / records.length / SCORE_MAX[key]) * 100)
      : 0,
  }));
}

export type Improvement = { key: ScoreKey; label: string; beforePct: number; afterPct: number; delta: number };

/**
 * Most improved category: compare the older half with the newer half of evaluations.
 * Needs at least 4 evaluations; returns null otherwise or when nothing improved.
 */
export const MIN_RECORDS_FOR_IMPROVEMENT = 4;
export function mostImproved(records: EvalRecord[]): Improvement | null {
  if (records.length < MIN_RECORDS_FOR_IMPROVEMENT) return null;
  const sorted = [...records].sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
  const half = Math.floor(sorted.length / 2);
  const older = sorted.slice(0, half);
  const newer = sorted.slice(sorted.length - half);
  const pct = (list: EvalRecord[], key: ScoreKey) => (list.reduce((s, r) => s + r.scores[key], 0) / list.length / SCORE_MAX[key]) * 100;
  const all = SCORE_KEYS.map((key) => {
    const beforePct = Math.round(pct(older, key));
    const afterPct = Math.round(pct(newer, key));
    return { key, label: SCORE_LABEL[key], beforePct, afterPct, delta: afterPct - beforePct };
  }).sort((a, b) => b.delta - a.delta);
  return all[0].delta > 0 ? all[0] : null;
}

/** Share of the question bank answered at least once. */
export function bankCoverage(answeredQuestionIds: Iterable<string>) {
  const ids = new Set(answeredQuestionIds);
  const total = QUESTIONS.length;
  const done = QUESTIONS.filter((q) => ids.has(q.id)).length;
  return { done, total, percent: Math.round((done / total) * 100) };
}
