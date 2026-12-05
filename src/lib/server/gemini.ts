import "server-only";
import { GoogleGenAI } from "@google/genai";
import { serverEnv } from "./env";
import { ApiError } from "./errors";

let client: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI {
  if (!serverEnv.geminiApiKey) {
    throw new ApiError(503, "AI_NOT_CONFIGURED", "서버에 Gemini API 키(GEMINI_API_KEY)가 설정되지 않았습니다.");
  }
  client ??= new GoogleGenAI({
    apiKey: serverEnv.geminiApiKey,
    httpOptions: { timeout: 120_000, ...(serverEnv.geminiBaseUrl ? { baseUrl: serverEnv.geminiBaseUrl } : {}) },
  });
  return client;
}
