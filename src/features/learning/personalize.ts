import "server-only";
import { generateJson, toGeminiSchema } from "@/lib/server/gemini";
import { serverEnv } from "@/lib/server/env";
import { ApiError } from "@/lib/server/errors";
import { getLesson } from "./catalog";
import { cleanPersonalized, PersonalizedSchema, type Personalized } from "./personalize-schema";

const SCHEMA = toGeminiSchema(PersonalizedSchema);

export const PERSONALIZE_SYSTEM = `You help a Korean beginner learner of English prepare for the OPIc speaking test (target IH).
The learner writes about their own experience in Korean. Turn it into English sentences they can actually say.

Absolute rules:
1. Use ONLY facts the learner wrote. Never invent places, people, times, numbers, feelings or events.
   If a natural answer needs a detail the learner did not give, write a placeholder in square brackets with a Korean label, e.g. [장소], [누구와], and list that detail in missing_info (in Korean).
2. facts_used: list, in Korean, each fact from the learner's text that you used.
3. sentences: 4-7 short, correct, beginner-friendly English sentences in a natural order for an OPIc answer. Use simple grammar. Each has a natural Korean translation (ko), 1-3 key words with Korean meanings (words), and a one-line easy Korean grammar note (grammar).
4. natural_expressions: 2-4 items. basic = a plain way to say part of the story, natural = a more natural spoken version with the SAME meaning, explanation in easy Korean.
5. comparisons: 2-3 items. beginner = a simple sentence; ih = the same content expanded to IH level using connectors (because, so, when, which) and specific wording, still using only the learner's facts or [placeholders]. ko = Korean meaning of the ih sentence. point = what changed, in easy Korean.
6. blanks: 3-5 fill-in-the-blank items built from your sentences. sentence must contain exactly one "___" replacing a single key word or short phrase; answer is that word; ko is the Korean meaning of the full sentence; hint is a short Korean hint.
7. Write every explanation in easy Korean for a beginner. Use natural American English.
8. If the text is not about the learner's experience or is unusable, return empty arrays and explain in missing_info.`;

export async function generatePersonalized(experience: string, templateId?: string): Promise<{ result: Personalized; model: string }> {
  const lesson = templateId ? getLesson(templateId) : undefined;
  const prompt = JSON.stringify(
    {
      learner_experience_korean: experience,
      answer_type: lesson ? { title_ko: lesson.title, intent_ko: lesson.concept.intent, order: lesson.concept.order?.map((o) => o.step) } : null,
    },
    null,
    2,
  );
  const model = serverEnv.evalModel;
  const json = await generateJson({ model, system: PERSONALIZE_SYSTEM, prompt, schema: SCHEMA, temperature: 0.4, thinking: "low" });
  const checked = PersonalizedSchema.safeParse(json);
  if (!checked.success) throw new ApiError(502, "AI_INVALID", "AI 결과 형식이 올바르지 않습니다. 다시 시도해 주세요.");
  return { result: cleanPersonalized(checked.data), model };
}
