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
    if (status === 429) {
      return jsonError(503, "AI_RATE_LIMITED", "무료 사용량 한도에 잠시 도달했습니다. 1~2분 뒤 다시 시도해 주세요.", { retryable: true });
    }
    const retryable = status >= 500;
    return jsonError(retryable ? 503 : 502, "AI_ERROR", retryable
      ? "AI 서비스가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도해 주세요."
      : "AI 요청이 거절되었습니다. Gemini API 키가 올바른지 확인해 주세요.", { retryable });
  }
  console.error("[route]", err);
  return jsonError(500, "INTERNAL", "서버 오류가 발생했습니다.", { retryable: true });
}
