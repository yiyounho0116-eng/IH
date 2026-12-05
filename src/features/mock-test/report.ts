import { QUESTION_TYPE_META, type QuestionType } from "@/features/questions/data";
import { SCORE_KEYS, SCORE_LABEL, SCORE_MAX, type EvaluationResult, type ScoreKey } from "@/features/evaluation/schema";
import { WEAKNESS_META, type WeaknessTag } from "@/features/evaluation/weakness";

export type MockAnswerForReport = {
  index: number;
  answerId: string | null;
  questionId: string;
  questionType: string;
  questionText: string;
  durationSec: number | null;
  result: EvaluationResult | null;
  status: string;
};

export type MockReport = {
  generated_at: string;
  answered: number;
  evaluated: number;
  total_questions: number;
  average_score: number | null;
  category_percent: Array<{ key: ScoreKey; label: string; percent: number }>;
  per_question: Array<{ index: number; answerId: string | null; questionType: string; questionText: string; total: number | null; durationSec: number | null; status: string }>;
  by_type: Array<{ type: string; label: string; average: number; count: number }>;
  strongest_type: string | null;
  weakest_type: string | null;
  repeated_weaknesses: Array<{ tag: WeaknessTag; label: string; count: number }>;
  repeated_grammar: Array<{ original: string; corrected: string; explanation: string; questionIndex: number }>;
  duration_buckets: Array<{ label: string; count: number }>;
  weakest_question: { index: number; questionText: string; total: number } | null;
  recommendations: string[];
  disclaimer: string;
};

const BUCKETS = [
  { label: "30초 미만", max: 30 },
  { label: "30~60초", max: 60 },
  { label: "1~2분", max: 120 },
  { label: "2분 이상", max: Infinity },
];

/** Aggregates per-question evaluations into the final mock-test report. Deterministic. */
export function buildMockReport(items: MockAnswerForReport[], now: Date = new Date()): MockReport {
  const evaluated = items.filter((i) => i.result);
  const avg = evaluated.length ? Math.round(evaluated.reduce((s, i) => s + i.result!.total_score, 0) / evaluated.length) : null;

  const category_percent = SCORE_KEYS.map((key) => ({
    key,
    label: SCORE_LABEL[key],
    percent: evaluated.length
      ? Math.round((evaluated.reduce((s, i) => s + i.result!.scores[key], 0) / evaluated.length / SCORE_MAX[key]) * 100)
      : 0,
  }));

  const typeMap = new Map<string, number[]>();
  for (const i of evaluated) typeMap.set(i.questionType, [...(typeMap.get(i.questionType) ?? []), i.result!.total_score]);
  const by_type = [...typeMap.entries()]
    .map(([type, list]) => ({ type, label: QUESTION_TYPE_META[type as QuestionType]?.ko ?? type, average: Math.round(list.reduce((a, b) => a + b, 0) / list.length), count: list.length }))
    .sort((a, b) => b.average - a.average);

  const tagCount = new Map<WeaknessTag, number>();
  for (const i of evaluated) {
    for (const tag of new Set(i.result!.weaknesses.map((w) => w.tag))) tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1);
  }
  const repeated_weaknesses = [...tagCount.entries()]
    .filter(([, c]) => c >= 2)
    .map(([tag, count]) => ({ tag, label: WEAKNESS_META[tag].label, count }))
    .sort((a, b) => b.count - a.count);

  const repeated_grammar = evaluated
    .flatMap((i) => i.result!.grammar_corrections.map((g) => ({ ...g, questionIndex: i.index })))
    .slice(0, 12);

  const duration_buckets = BUCKETS.map((b, idx) => ({
    label: b.label,
    count: items.filter((i) => i.durationSec != null && i.durationSec < b.max && (idx === 0 || i.durationSec >= BUCKETS[idx - 1].max)).length,
  }));

  const weakest = evaluated.length ? evaluated.reduce((min, i) => (i.result!.total_score < min.result!.total_score ? i : min)) : null;

  const recommendations: string[] = [];
  for (const w of repeated_weaknesses.slice(0, 3)) recommendations.push(`${w.label}: ${WEAKNESS_META[w.tag].drill}`);
  if (by_type.length > 1) recommendations.push(`가장 낮은 유형인 '${by_type.at(-1)!.label}' 질문을 Practice에서 집중 연습하세요.`);
  const short = items.filter((i) => i.durationSec != null && i.durationSec < 30).length;
  if (short >= 3) recommendations.push(`30초 미만 답변이 ${short}개입니다. 문항당 1분 이상 말하는 연습이 필요합니다.`);

  return {
    generated_at: now.toISOString(),
    answered: items.filter((i) => i.answerId).length,
    evaluated: evaluated.length,
    total_questions: items.length,
    average_score: avg,
    category_percent,
    per_question: items.map((i) => ({ index: i.index, answerId: i.answerId, questionType: i.questionType, questionText: i.questionText, total: i.result?.total_score ?? null, durationSec: i.durationSec, status: i.status })),
    by_type,
    strongest_type: by_type[0]?.label ?? null,
    weakest_type: by_type.length > 1 ? by_type.at(-1)!.label : null,
    repeated_weaknesses,
    repeated_grammar,
    duration_buckets,
    weakest_question: weakest ? { index: weakest.index, questionText: weakest.questionText, total: weakest.result!.total_score } : null,
    recommendations,
    disclaimer: "실제 OPIc 진행 방식을 참고한 연습용 모의고사이며, 공식 시험이나 공식 등급과 같지 않습니다.",
  };
}
