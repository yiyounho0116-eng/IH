import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { isOpenAIConfigured } from "@/lib/server/env";
import { validateAudio, baseMimeType, extensionFor, MAX_AUDIO_BYTES } from "@/features/recording/validation";
import { getQuestion } from "@/features/questions/data";
import { RECORDINGS_BUCKET, transcribeStoredAnswer } from "@/features/data/pipeline";
import type { Json } from "@/types/database";

export const maxDuration = 60;

const SpeechMetricsSchema = z
  .object({
    duration_sec: z.number().min(0).max(600),
    speaking_time_sec: z.number().min(0).max(600),
    silence_ratio: z.number().min(0).max(1),
    long_pause_count: z.number().int().min(0).max(500),
    longest_pause_sec: z.number().min(0).max(600),
  })
  .nullable();

const FieldsSchema = z.object({
  answerId: z.uuid(),
  questionId: z.string().min(1).max(64),
  durationSec: z.coerce.number().min(0).max(600),
  retryOf: z.uuid().optional(),
  mockTestId: z.uuid().optional(),
  questionIndex: z.coerce.number().int().min(0).max(30).optional(),
});

/**
 * Receives a recorded answer, stores it in Supabase Storage, creates the answer row
 * and runs speech-to-text on the server. The OpenAI key never leaves the server.
 */
export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireUser();

    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > MAX_AUDIO_BYTES + 64 * 1024) {
      return jsonError(413, "FILE_TOO_LARGE", `파일이 너무 큽니다 (최대 ${MAX_AUDIO_BYTES / 1024 / 1024}MB).`);
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof Blob)) return jsonError(400, "NO_FILE", "녹음 파일이 없습니다.");

    const parsed = FieldsSchema.safeParse({
      answerId: form.get("answerId"),
      questionId: form.get("questionId"),
      durationSec: form.get("durationSec"),
      retryOf: form.get("retryOf") || undefined,
      mockTestId: form.get("mockTestId") || undefined,
      questionIndex: form.get("questionIndex") ?? undefined,
    });
    if (!parsed.success) return jsonError(400, "INVALID_FIELDS", "요청 값이 올바르지 않습니다.");
    const f = parsed.data;

    let speechMetrics: z.infer<typeof SpeechMetricsSchema> = null;
    const rawMetrics = form.get("speechMetrics");
    if (typeof rawMetrics === "string" && rawMetrics !== "null") {
      const m = SpeechMetricsSchema.safeParse(JSON.parse(rawMetrics));
      speechMetrics = m.success ? m.data : null;
    }

    const check = validateAudio({ size: file.size, type: file.type, durationSec: f.durationSec });
    if (!check.ok) return jsonError(400, check.code, check.message);

    const question = getQuestion(f.questionId);
    if (!question) return jsonError(400, "UNKNOWN_QUESTION", "알 수 없는 질문입니다.");

    // Mock-test answers must belong to an in-progress test of this user.
    let mode: "practice" | "mock" = "practice";
    if (f.mockTestId) {
      const { data: test } = await supabase.from("mock_tests").select("id, status, questions").eq("id", f.mockTestId).maybeSingle();
      if (!test) return jsonError(404, "MOCK_NOT_FOUND", "모의고사를 찾을 수 없습니다.");
      if (test.status !== "in_progress") return jsonError(409, "MOCK_CLOSED", "이미 종료된 모의고사입니다.");
      const qs = test.questions as Array<{ id: string }>;
      if (f.questionIndex == null || qs[f.questionIndex]?.id !== f.questionId) {
        return jsonError(400, "MOCK_QUESTION_MISMATCH", "모의고사 문항 정보가 일치하지 않습니다.");
      }
      mode = "mock";
    }

    const mime = baseMimeType(file.type);
    const audioPath = `${user.id}/${f.answerId}.${extensionFor(mime)}`;

    const { data: existing } = await supabase.from("answers").select("id, status, transcript").eq("id", f.answerId).maybeSingle();
    if (existing && existing.transcript && existing.status !== "stt_failed") {
      // Idempotent retry after a network error: the work is already done.
      return NextResponse.json(mode === "mock" ? { answerId: f.answerId, status: existing.status } : { answerId: f.answerId, status: existing.status, transcript: existing.transcript });
    }

    const upload = await supabase.storage.from(RECORDINGS_BUCKET).upload(audioPath, file, { contentType: mime, upsert: true });
    if (upload.error) {
      console.error("[storage]", upload.error.message);
      return jsonError(502, "STORAGE_UPLOAD_FAILED", "녹음 파일을 저장하지 못했습니다. 다시 시도해 주세요.", { retryable: true });
    }

    const { error: rowError } = await supabase.from("answers").upsert({
      id: f.answerId,
      user_id: user.id,
      mode,
      mock_test_id: f.mockTestId ?? null,
      question_index: f.questionIndex ?? null,
      question_id: question.id,
      question_type: question.type,
      question_text: question.text,
      audio_path: audioPath,
      mime_type: mime,
      size_bytes: file.size,
      duration_sec: Math.round(f.durationSec * 10) / 10,
      speech_metrics: speechMetrics as Json,
      retry_of: f.retryOf ?? null,
      status: "uploaded",
    });
    if (rowError) throw rowError;

    if (!isOpenAIConfigured()) {
      return jsonError(503, "OPENAI_NOT_CONFIGURED", "녹음은 저장되었지만 서버에 OpenAI API 키가 없어 음성 인식을 할 수 없습니다.", { answerId: f.answerId, saved: true });
    }

    try {
      const { transcript } = await transcribeStoredAnswer(supabase, f.answerId, file);
      if (mode === "mock") return NextResponse.json({ answerId: f.answerId, status: "transcribed" });
      return NextResponse.json({ answerId: f.answerId, status: "transcribed", transcript });
    } catch (err) {
      const res = handleRouteError(err);
      const body = await res.json();
      return NextResponse.json({ error: { ...body.error, answerId: f.answerId, saved: true } }, { status: res.status });
    }
  } catch (err) {
    return handleRouteError(err);
  }
}
