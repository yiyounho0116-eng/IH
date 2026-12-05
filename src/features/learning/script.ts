import "server-only";
import { generateJson, toGeminiSchema } from "@/lib/server/gemini";
import { serverEnv } from "@/lib/server/env";
import { ApiError } from "@/lib/server/errors";
import { QUESTION_TYPE_META, type Question } from "@/features/questions/data";
import { cleanScript, ScriptSchema, type ScriptResult } from "./script-schema";

const SCHEMA = toGeminiSchema(ScriptSchema);

export const SCRIPT_SYSTEM = `You are an English speaking coach for a Korean beginner preparing for the OPIc test (target IH).
The learner answers an OPIc question in writing. They write in English where they can and in Korean where they don't know the English.
Turn the draft into a natural spoken answer script at IH level.

Absolute rules:
1. Keep the learner's content. Use ONLY the facts, opinions and experiences in the draft. Never invent places, people, times, numbers, feelings or events.
   You may add connectors, natural phrasing and light structure (opening and closing sentences) that add no new facts.
   If the answer needs a detail the learner did not give, write a placeholder in square brackets with a Korean label, e.g. [장소], and list it in missing_info (Korean).
2. Keep the tense the question needs (past for experiences, present for routines and descriptions).
3. IH level means: paragraph-length, clear order, connectors (because, so, when, after that), some specific detail, natural spoken American English. Not academic, not overly advanced words. Short sentences a beginner can memorise and say.
4. script: the full answer as 6-14 sentences in order. Each has a natural Korean translation (ko).
5. korean_parts: every Korean segment from the draft and the English you used for it.
6. corrections: up to 8 of the learner's own English parts that you changed: original (as written), improved, reason (easy Korean, e.g. 시제, 관사, 더 자연스러운 표현).
7. key_expressions: 3-6 useful phrases from the script with Korean meanings.
8. kept_facts: the learner's facts you kept, in Korean, one short item each.
9. tips: 1-3 short Korean tips for making the answer stronger next time, phrased as suggestions to add the learner's own details (do not supply the details yourself).
10. If the draft does not answer the question or is unusable, return an empty script and explain in missing_info.
Write all explanations in easy Korean.`;

export async function generateScript(question: Question, draft: string): Promise<{ result: ScriptResult; model: string }> {
  const meta = QUESTION_TYPE_META[question.type];
  const prompt = JSON.stringify(
    {
      question: question.text,
      question_type: `${meta.label} (${meta.ko}): ${meta.tip}`,
      learner_draft_mixed_english_korean: draft,
    },
    null,
    2,
  );
  const model = serverEnv.evalModel;
  const json = await generateJson({ model, system: SCRIPT_SYSTEM, prompt, schema: SCHEMA, temperature: 0.3, thinking: "low" });
  const checked = ScriptSchema.safeParse(json);
  if (!checked.success) throw new ApiError(502, "AI_INVALID", "AI 결과 형식이 올바르지 않습니다. 다시 시도해 주세요.");
  return { result: cleanScript(checked.data), model };
}
