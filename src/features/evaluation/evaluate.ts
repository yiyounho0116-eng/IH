import "server-only";
import { z } from "zod";
import { getGemini } from "@/lib/server/gemini";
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

type JsonSchema = { [key: string]: unknown };

/** Zod emits ±MAX_SAFE_INTEGER bounds for ints; replace them with real ones Gemini can enforce. */
function tidySchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(tidySchema);
  if (!node || typeof node !== "object") return node;
  const out: JsonSchema = {};
  for (const [k, v] of Object.entries(node as JsonSchema)) {
    if (k === "$schema") continue;
    if ((k === "minimum" || k === "maximum") && Math.abs(Number(v)) >= Number.MAX_SAFE_INTEGER) continue;
    out[k] = tidySchema(v);
  }
  if (out.type === "integer") out.minimum = 0;
  return out;
}

/** JSON Schema sent to Gemini (structured output). Built once from the Zod schema. */
export function buildResponseSchema(): JsonSchema {
  const schema = tidySchema(z.toJSONSchema(ModelEvaluationSchema)) as JsonSchema;
  const scores = (schema.properties as Record<string, JsonSchema>).scores.properties as Record<string, JsonSchema>;
  for (const [key, max] of Object.entries(SCORE_MAX)) scores[key].maximum = max;
  return schema;
}
const RESPONSE_JSON_SCHEMA = buildResponseSchema();

/** Calls Gemini with a JSON schema and returns the validated result. */
export async function evaluateAnswer(input: EvaluationInput): Promise<{ result: EvaluationResult; model: string }> {
  const ai = getGemini();
  const model = serverEnv.evalModel;
  const response = await ai.models.generateContent({
    model,
    contents: [{ role: "user", parts: [{ text: buildUserPrompt(input) }] }],
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseJsonSchema: RESPONSE_JSON_SCHEMA,
      temperature: 0.3,
    },
  });
  const text = response.text;
  if (!text) throw new ApiError(502, "EVAL_EMPTY", "AI 평가 결과를 받지 못했습니다. 다시 시도해 주세요.");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ApiError(502, "EVAL_INVALID", "AI 평가 결과를 해석하지 못했습니다. 다시 시도해 주세요.");
  }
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
