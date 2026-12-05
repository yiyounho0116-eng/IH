import "server-only";
import { generateJson, toGeminiSchema, type JsonSchema } from "@/lib/server/gemini";
import { serverEnv } from "@/lib/server/env";
import { ApiError } from "@/lib/server/errors";
import { buildUserPrompt, SYSTEM_PROMPT, type EvaluationInput } from "./prompt";
import {
  clampScores,
  DISCLAIMER,
  EVAL_SCHEMA_VERSION,
  ModelEvaluationSchema,
  SCORE_MAX,
  totalScore,
  type EvaluationResult,
  type ModelEvaluation,
} from "./schema";
import type { WeaknessTag } from "./weakness";

/** JSON Schema sent to Gemini, with each score bounded by the rubric maximum. */
export function buildResponseSchema(): JsonSchema {
  const schema = toGeminiSchema(ModelEvaluationSchema);
  const scores = (schema.properties as Record<string, JsonSchema>).scores.properties as Record<string, JsonSchema>;
  for (const [key, max] of Object.entries(SCORE_MAX)) scores[key].maximum = max;
  return schema;
}
const RESPONSE_JSON_SCHEMA = buildResponseSchema();

/** Calls Gemini with a JSON schema and returns the validated result. */
export async function evaluateAnswer(input: EvaluationInput): Promise<{ result: EvaluationResult; model: string }> {
  const model = serverEnv.evalModel;
  const json = await generateJson({ model, system: SYSTEM_PROMPT, prompt: buildUserPrompt(input), schema: RESPONSE_JSON_SCHEMA });
  // Validate: never store unvalidated model output.
  const checked = ModelEvaluationSchema.safeParse(json);
  if (!checked.success) throw new ApiError(502, "EVAL_INVALID", "AI 평가 결과 형식이 올바르지 않습니다. 다시 시도해 주세요.");
  return { result: finalizeEvaluation(checked.data, input), model };
}

/** Server-side post-processing: clamp scores, recompute total, add deterministic checks. */
export function finalizeEvaluation(raw: ModelEvaluation, input: EvaluationInput): EvaluationResult {
  const scores = clampScores(raw.scores);
  const weaknesses = [...raw.weaknesses];
  const has = (t: WeaknessTag) => weaknesses.some((w) => w.tag === t);

  // Deterministic signals backed by measured data.
  const minWords = input.questionType === "roleplay" ? 40 : 60;
  if (input.textMetrics.word_count < minWords && !has("short_answer")) {
    weaknesses.push({
      tag: "short_answer",
      severity: input.textMetrics.word_count < minWords / 2 ? "high" : "medium",
      evidence: `${input.textMetrics.word_count} words`,
      description: `답변이 ${input.textMetrics.word_count}단어로 짧습니다. IH 수준에서는 문단 길이(대략 ${minWords}단어 이상)의 답변이 필요합니다.`,
    });
  }
  if (input.textMetrics.filler_count >= 5 && !has("filler_overuse")) {
    weaknesses.push({
      tag: "filler_overuse",
      severity: input.textMetrics.filler_count >= 10 ? "high" : "medium",
      evidence: `${input.textMetrics.filler_count} fillers (um/uh)`,
      description: `전사문에서 um/uh 같은 필러가 ${input.textMetrics.filler_count}회 확인되었습니다.`,
    });
  }

  let confidence = raw.confidence;
  if (!input.speechMetrics && confidence.level === "high") {
    confidence = { level: "medium", reason: `${confidence.reason} (음성 분석 데이터가 없어 유창성은 텍스트 기준으로만 평가했습니다.)` };
  }

  return {
    ...raw,
    scores,
    weaknesses,
    confidence,
    schema_version: EVAL_SCHEMA_VERSION,
    total_score: totalScore(scores),
    speech_metrics_used: Boolean(input.speechMetrics),
    text_metrics: input.textMetrics,
    disclaimer: DISCLAIMER,
  };
}
