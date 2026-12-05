import "server-only";
import { NextResponse } from "next/server";
import { ApiError } from "./openai";
import OpenAI from "openai";

export function jsonError(status: number, code: string, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: { code, message, ...extra } }, { status });
}

/** Convert any thrown error into a JSON error response without leaking secrets. */
export function handleRouteError(err: unknown) {
  if (err instanceof ApiError) return jsonError(err.status, err.code, err.message);
  if (err instanceof OpenAI.APIError) {
    const status = err.status ?? 502;
    const retryable = status === 429 || status >= 500;
    console.error("[openai]", status, err.message);
    return jsonError(retryable ? 503 : 502, "OPENAI_ERROR", retryable
      ? "AI 서비스가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도해 주세요."
      : "AI 요청이 거절되었습니다. 서버 로그를 확인해 주세요.", { retryable });
  }
  console.error("[route]", err);
  return jsonError(500, "INTERNAL", "서버 오류가 발생했습니다.", { retryable: true });
}
