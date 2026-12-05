import { z } from "zod";

/** What the model must return for "내 경험으로 문장 만들기". */
export const PersonalizedSchema = z.object({
  sentences: z.array(
    z.object({
      en: z.string(),
      ko: z.string(),
      words: z.array(z.object({ word: z.string(), meaning: z.string() })),
      grammar: z.string(),
    }),
  ),
  natural_expressions: z.array(z.object({ basic: z.string(), natural: z.string(), explanation: z.string() })),
  comparisons: z.array(z.object({ beginner: z.string(), ih: z.string(), ko: z.string(), point: z.string() })),
  blanks: z.array(z.object({ sentence: z.string(), answer: z.string(), ko: z.string(), hint: z.string() })),
  facts_used: z.array(z.string()),
  missing_info: z.array(z.string()),
});
export type Personalized = z.infer<typeof PersonalizedSchema>;

export const PersonalizeInputSchema = z.object({
  experience: z.string().trim().min(5, "경험을 조금 더 자세히 적어 주세요.").max(600, "600자 이내로 적어 주세요."),
  templateId: z.string().max(40).optional(),
});

/** Keep only usable blanks (exactly one ___ and an answer that fits it). */
export function cleanPersonalized(p: Personalized): Personalized {
  return {
    ...p,
    sentences: p.sentences.slice(0, 8),
    natural_expressions: p.natural_expressions.slice(0, 5),
    comparisons: p.comparisons.slice(0, 4),
    blanks: p.blanks.filter((b) => b.sentence.split("___").length === 2 && b.answer.trim().length > 0).slice(0, 5),
  };
}
