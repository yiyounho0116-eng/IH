import "server-only";
import { GoogleGenAI, type ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { serverEnv } from "./env";
import { ApiError } from "./errors";

let client: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI {
  if (!serverEnv.geminiApiKey) {
    throw new ApiError(503, "AI_NOT_CONFIGURED", "서버에 Gemini API 키(GEMINI_API_KEY)가 설정되지 않았습니다.");
  }
  client ??= new GoogleGenAI({
    apiKey: serverEnv.geminiApiKey,
    httpOptions: { timeout: 110_000, ...(serverEnv.geminiBaseUrl ? { baseUrl: serverEnv.geminiBaseUrl } : {}) },
  });
  return client;
}

export type JsonSchema = { [key: string]: unknown };

/** Zod emits ±MAX_SAFE_INTEGER bounds for ints; drop them (and $schema) so Gemini accepts the schema. */
export function toGeminiSchema(schema: z.ZodType): JsonSchema {
  const tidy = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(tidy);
    if (!node || typeof node !== "object") return node;
    const out: JsonSchema = {};
    for (const [k, v] of Object.entries(node as JsonSchema)) {
      if (k === "$schema") continue;
      if ((k === "minimum" || k === "maximum") && Math.abs(Number(v)) >= Number.MAX_SAFE_INTEGER) continue;
      out[k] = tidy(v);
    }
    if (out.type === "integer") out.minimum = 0;
    return out;
  };
  return tidy(z.toJSONSchema(schema)) as JsonSchema;
}

/** One structured-output call. Returns parsed JSON; the caller must validate it. */
export async function generateJson(args: { model: string; system: string; prompt: string; schema: JsonSchema; temperature?: number; thinking?: "minimal" | "low" | "medium" | "high" }): Promise<unknown> {
  const response = await getGemini().models.generateContent({
    model: args.model,
    contents: [{ role: "user", parts: [{ text: args.prompt }] }],
    config: {
      systemInstruction: args.system,
      responseMimeType: "application/json",
      responseJsonSchema: args.schema,
      temperature: args.temperature ?? 0.3,
      ...(args.thinking ? { thinkingConfig: { thinkingLevel: args.thinking as ThinkingLevel } } : {}),
    },
  });
  const text = response.text;
  if (!text) throw new ApiError(502, "AI_EMPTY", "AI 결과를 받지 못했습니다. 다시 시도해 주세요.");
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(502, "AI_INVALID", "AI 결과를 해석하지 못했습니다. 다시 시도해 주세요.");
  }
}
