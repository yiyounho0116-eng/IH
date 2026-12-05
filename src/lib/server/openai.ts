import "server-only";
import OpenAI from "openai";
import { serverEnv } from "./env";

let client: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (!serverEnv.openaiApiKey) {
    throw new ApiError(503, "OPENAI_NOT_CONFIGURED", "OpenAI API 키가 서버에 설정되지 않았습니다.");
  }
  client ??= new OpenAI({ apiKey: serverEnv.openaiApiKey, maxRetries: 2, timeout: 120_000 });
  return client;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
