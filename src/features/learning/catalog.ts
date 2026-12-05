import { BASIC_UNITS } from "./content/basics";
import { TEMPLATES } from "./content/templates";
import { EXPRESSION_CATEGORIES } from "./content/expressions";
import type { Expression, Lesson } from "./types";
import type { QuestionType } from "@/features/questions/data";

export { BASIC_UNITS, TEMPLATES, EXPRESSION_CATEGORIES };

export const ALL_LESSONS: Lesson[] = [...BASIC_UNITS, ...TEMPLATES];
export const ALL_EXPRESSIONS: Expression[] = EXPRESSION_CATEGORIES.flatMap((c) => c.items);

export function getLesson(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function getExpression(id: string): Expression | undefined {
  return ALL_EXPRESSIONS.find((e) => e.id === id);
}

/** Templates that prepare for a question type (used by Practice). */
export function templatesForType(type: QuestionType): Lesson[] {
  return TEMPLATES.filter((t) => t.questionTypes.includes(type));
}

/** Fill a builder pattern with the learner's own words. Empty slots stay as [label]. */
export function fillPattern(pattern: string[], slots: { id: string; label: string }[], values: Record<string, string>): string {
  return pattern
    .map((line) =>
      line.replace(/\{(\w+)\}/g, (_, id: string) => {
        const v = values[id]?.trim();
        return v ? v : `[${slots.find((s) => s.id === id)?.label ?? id}]`;
      }),
    )
    .join(" ");
}
