import { z } from "zod";

/** Result of turning a mixed English/Korean draft into an IH-level answer script. */
export const ScriptSchema = z.object({
  script: z.array(z.object({ en: z.string(), ko: z.string() })),
  korean_parts: z.array(z.object({ korean: z.string(), english: z.string() })),
  corrections: z.array(z.object({ original: z.string(), improved: z.string(), reason: z.string() })),
  key_expressions: z.array(z.object({ en: z.string(), ko: z.string() })),
  kept_facts: z.array(z.string()),
  missing_info: z.array(z.string()),
  tips: z.array(z.string()),
});
export type ScriptResult = z.infer<typeof ScriptSchema>;

export const ScriptInputSchema = z.object({
  questionId: z.string().min(1).max(64),
  draft: z.string().trim().min(10, "답변을 조금 더 적어 주세요.").max(1500, "1500자 이내로 적어 주세요."),
});

export function cleanScript(r: ScriptResult): ScriptResult {
  return {
    ...r,
    script: r.script.filter((s) => s.en.trim()).slice(0, 16),
    korean_parts: r.korean_parts.slice(0, 12),
    corrections: r.corrections.slice(0, 8),
    key_expressions: r.key_expressions.slice(0, 6),
    tips: r.tips.slice(0, 3),
  };
}

/** Counts Hangul characters, used to tell the learner how much was written in Korean. */
export function koreanRatio(text: string): number {
  const letters = text.replace(/[\s\d\p{P}]/gu, "");
  if (!letters.length) return 0;
  const hangul = (letters.match(/[가-힣ㄱ-ㆎ]/g) ?? []).length;
  return hangul / letters.length;
}
