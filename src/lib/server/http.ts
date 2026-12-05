import "server-only";
import { NextResponse } from "next/server";
import { ApiError as GeminiApiError } from "@google/genai";
import { ApiError } from "./errors";

export function jsonError(status: number, code: string, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: { code, message, ...extra } }, { status });
}

/** Convert any thrown error into a JSON error response without leaking secrets. */
export function handleRouteError(err: unknown) {
  if (err instanceof ApiError) return jsonError(err.status, err.code, err.message);
  if (err instanceof GeminiApiError) {
    const status = err.status ?? 502;
    console.error("[gemini]", status, err.message);
    return geminiError(status, err.message);
  }
  if (err instanceof Error && (err.name === "AbortError" || /timed? ?out/i.test(err.message))) {
    console.error("[gemini] timeout", err.message);
    return jsonError(504, "AI_TIMEOUT", "AI 응답이 너무 오래 걸렸어요. 답변을 조금 짧게 하거나 잠시 후 다시 시도해 주세요. (AI 시간 초과)", { retryable: true });
  }
  console.error("[route]", err);
  return jsonError(500, "INTERNAL", "서버 오류가 발생했습니다.", { retryable: true });
}

/** Map a Gemini error to a message the learner can act on. The detail code helps diagnose without exposing secrets. */
function geminiError(status: number, message: string) {
  const m = message.toLowerCase();
  const tag = ` (Gemini ${status})`;
  if (status === 429) {
    const daily = m.includes("per day") || m.includes("perday");
    return jsonError(503, "AI_RATE_LIMITED", (daily ? "오늘 무료 사용량을 모두 썼어요. 내일 다시 시도해 주세요." : "무료 사용량 한도에 잠시 도달했습니다. 1~2분 뒤 다시 시도해 주세요.") + tag, { retryable: true });
  }
  if (status === 401 || status === 403 || m.includes("api key") || m.includes("api_key") || m.includes("unauthenticated") || m.includes("permission")) {
    return jsonError(502, "AI_KEY", "Gemini API 키가 거절되었어요. Vercel의 GEMINI_API_KEY 값이 맞는지 확인해 주세요." + tag, { retryable: false });
  }
  if (status === 404 || m.includes("not found") || m.includes("is not supported")) {
    return jsonError(502, "AI_MODEL", "지정한 Gemini 모델을 쓸 수 없어요. GEMINI_EVAL_MODEL 설정을 확인해 주세요." + tag, { retryable: false });
  }
  if (status >= 500) {
    return jsonError(503, "AI_ERROR", "AI 서비스가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도해 주세요." + tag, { retryable: true });
  }
  return jsonError(502, "AI_ERROR", "AI 요청이 거절되었습니다. 잠시 후 다시 시도해 주세요." + tag, { retryable: false });
}
