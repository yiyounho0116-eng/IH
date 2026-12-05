import type { SpeechMetrics } from "./types";

export type SttResponse = { answerId: string; status: string; transcript?: string };
export type ApiErrorBody = { code: string; message: string; retryable?: boolean; answerId?: string; saved?: boolean };

export class ClientApiError extends Error {
  constructor(public status: number, public body: ApiErrorBody) {
    super(body.message);
  }
  get retryable() {
    return this.status === 0 || this.status >= 500 || this.body.retryable === true;
  }
}

async function parse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ClientApiError(res.status, data?.error ?? {
      code: "HTTP_" + res.status,
      message: res.status === 504 ? "서버 응답 시간이 초과됐어요. 잠시 후 다시 시도해 주세요. (오류 504)" : `요청에 실패했습니다. (오류 ${res.status})`,
    });
  }
  return data as T;
}

/** fetch with one automatic retry on network errors. */
export async function apiFetch<T>(input: string, init?: RequestInit, retries = 1): Promise<T> {
  try {
    return await parse<T>(await fetch(input, init));
  } catch (err) {
    if (err instanceof ClientApiError) throw err;
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 1200));
      return apiFetch<T>(input, init, retries - 1);
    }
    throw new ClientApiError(0, { code: "NETWORK", message: "네트워크 연결을 확인한 뒤 다시 시도해 주세요.", retryable: true });
  }
}

export function uploadAnswer(args: {
  blob: Blob;
  answerId: string;
  questionId: string;
  durationSec: number;
  speechMetrics: SpeechMetrics | null;
  retryOf?: string | null;
  mockTestId?: string;
  questionIndex?: number;
  transcript: string;
}): Promise<SttResponse> {
  const form = new FormData();
  form.set("file", args.blob, `answer.${args.blob.type.includes("mp4") ? "m4a" : "webm"}`);
  form.set("answerId", args.answerId);
  form.set("questionId", args.questionId);
  form.set("durationSec", String(Math.round(args.durationSec * 10) / 10));
  form.set("speechMetrics", JSON.stringify(args.speechMetrics));
  if (args.retryOf) form.set("retryOf", args.retryOf);
  if (args.mockTestId) form.set("mockTestId", args.mockTestId);
  if (args.questionIndex != null) form.set("questionIndex", String(args.questionIndex));
  form.set("transcript", args.transcript);
  return apiFetch<SttResponse>("/api/stt", { method: "POST", body: form });
}
