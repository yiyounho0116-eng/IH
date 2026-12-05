import { z } from "zod";

/** Result of turning a mixed English/Korean draft into an IH-level answer script. */
export const ScriptSchema = z.object({
  outline: z.array(z.object({ label: z.string(), ko: z.string() })),
  script: z.array(z.object({ en: z.string(), ko: z.string(), part: z.int() })),
  korean_parts: z.array(z.object({ korean: z.string(), english: z.string() })),
  corrections: z.array(z.object({ original: z.string(), improved: z.string(), reason: z.string() })),
  key_expressions: z.array(z.object({ en: z.string(), ko: z.string() })),
  kept_facts: z.array(z.string()),
  missing_info: z.array(z.string()),
  tips: z.array(z.string()),
});
export type ScriptResult = z.infer<typeof ScriptSchema>;
export type ScriptSentence = ScriptResult["script"][number];

export const ScriptInputSchema = z.object({
  questionId: z.string().min(1).max(64),
  draft: z.string().trim().min(10, "답변을 조금 더 적어 주세요.").max(1500, "1500자 이내로 적어 주세요."),
});

export function cleanScript(r: ScriptResult): ScriptResult {
  const outline = (r.outline ?? []).filter((o) => o.label.trim()).slice(0, 7);
  const maxPart = Math.max(outline.length - 1, 0);
  return {
    ...r,
    outline,
    script: r.script
      .filter((s) => s.en.trim())
      .slice(0, 30)
      .map((s) => ({ ...s, part: Math.min(Math.max(Number.isInteger(s.part) ? s.part : 0, 0), maxPart) })),
    korean_parts: (r.korean_parts ?? []).slice(0, 12),
    corrections: (r.corrections ?? []).slice(0, 12),
    key_expressions: (r.key_expressions ?? []).slice(0, 7),
    kept_facts: r.kept_facts ?? [],
    missing_info: r.missing_info ?? [],
    tips: (r.tips ?? []).slice(0, 3),
  };
}

/** Group sentences into paragraphs by outline part, in order. */
export function scriptParagraphs(r: ScriptResult): { label: string | null; ko: string | null; sentences: (ScriptSentence & { index: number })[] }[] {
  const groups: { label: string | null; ko: string | null; part: number; sentences: (ScriptSentence & { index: number })[] }[] = [];
  r.script.forEach((s, index) => {
    const last = groups[groups.length - 1];
    if (last && last.part === s.part) last.sentences.push({ ...s, index });
    else groups.push({ part: s.part, label: r.outline[s.part]?.label ?? null, ko: r.outline[s.part]?.ko ?? null, sentences: [{ ...s, index }] });
  });
  return groups.map(({ label, ko, sentences }) => ({ label, ko, sentences }));
}

/** Estimated speaking time in seconds for a learner (about 120-140 words per minute). */
export function speakingSeconds(text: string): { min: number; max: number } {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const round = (n: number) => Math.round(n / 10) * 10;
  return { min: round((words / 140) * 60), max: round((words / 120) * 60) };
}

export function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m ? (s ? `${m}분 ${s}초` : `${m}분`) : `${s}초`;
}

/** Counts Hangul characters, used to tell the learner how much was written in Korean. */
export function koreanRatio(text: string): number {
  const letters = text.replace(/[\s\d\p{P}]/gu, "");
  if (!letters.length) return 0;
  const hangul = (letters.match(/[가-힣ㄱ-ㆎ]/g) ?? []).length;
  return hangul / letters.length;
}
