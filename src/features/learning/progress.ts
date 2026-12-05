import { ALL_EXPRESSIONS, ALL_LESSONS, BASIC_UNITS, TEMPLATES } from "./catalog";
import { QUESTION_TYPE_META, type QuestionType } from "@/features/questions/data";

export type LearningKind = "unit" | "template" | "expression" | "sentence" | "generation";

export type LearningItem = {
  kind: LearningKind;
  itemId: string;
  completed: boolean;
  memorized: boolean;
  needsReview: boolean;
  lastStep: number;
  data: unknown;
  updatedAt: string;
};

export type ReviewSentence = { itemId: string; en: string; ko: string; source: string; updatedAt: string };

const pct = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);

/** Learning Mode progress computed only from the learner's saved records. */
export function learningSummary(items: LearningItem[]) {
  const byKey = new Map(items.map((i) => [`${i.kind}:${i.itemId}`, i]));
  const done = (kind: LearningKind, id: string) => byKey.get(`${kind}:${id}`)?.completed ?? false;

  const basicsDone = BASIC_UNITS.filter((u) => done("unit", u.id)).length;
  const templatesDone = TEMPLATES.filter((t) => done("template", t.id)).length;
  const memorized = ALL_EXPRESSIONS.filter((e) => byKey.get(`expression:${e.id}`)?.memorized).length;

  const types = Object.keys(QUESTION_TYPE_META) as QuestionType[];
  const byType = types
    .map((type) => {
      const lessons = ALL_LESSONS.filter((l) => l.questionTypes.includes(type));
      const completed = lessons.filter((l) => done(l.kind, l.id)).length;
      return { type, label: QUESTION_TYPE_META[type].label, ko: QUESTION_TYPE_META[type].ko, total: lessons.length, completed, percent: pct(completed, lessons.length) };
    })
    .filter((t) => t.total > 0);

  const reviewSentences: ReviewSentence[] = items
    .filter((i) => i.kind === "sentence" && i.needsReview)
    .flatMap((i) => {
      const d = i.data as { en?: string; ko?: string; source?: string } | null;
      return d?.en ? [{ itemId: i.itemId, en: d.en, ko: d.ko ?? "", source: d.source ?? "", updatedAt: i.updatedAt }] : [];
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const reviewExpressions = ALL_EXPRESSIONS.filter((e) => byKey.get(`expression:${e.id}`)?.needsReview);

  const inProgress = items
    .filter((i) => (i.kind === "unit" || i.kind === "template") && !i.completed && i.lastStep > 0)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .flatMap((i) => {
      const lesson = ALL_LESSONS.find((l) => l.id === i.itemId);
      return lesson ? [{ lesson, step: i.lastStep }] : [];
    });

  return {
    basics: { done: basicsDone, total: BASIC_UNITS.length, percent: pct(basicsDone, BASIC_UNITS.length) },
    templates: { done: templatesDone, total: TEMPLATES.length, percent: pct(templatesDone, TEMPLATES.length) },
    expressions: { done: memorized, total: ALL_EXPRESSIONS.length, percent: pct(memorized, ALL_EXPRESSIONS.length) },
    byType,
    reviewSentences,
    reviewExpressions,
    inProgress,
    hasAny: items.length > 0,
  };
}

/** Stable id for a saved sentence so saving it twice does not duplicate it. */
export function sentenceKey(en: string): string {
  let h = 5381;
  const s = en.trim().toLowerCase();
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `s-${(h >>> 0).toString(36)}-${s.length}`;
}
