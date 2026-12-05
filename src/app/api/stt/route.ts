import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { validateAudio, baseMimeType, extensionFor, MAX_AUDIO_BYTES } from "@/features/recording/validation";
import { getQuestion } from "@/features/questions/data";
import { RECORDINGS_BUCKET } from "@/features/data/pipeline";
import type { Json } from "@/types/database";

export const maxDuration = 30;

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
  transcript: z.string().max(6000).default(""),
});

/**
 * Receives a recorded answer plus the transcript produced by the browser's built-in
 * speech recognition, stores the audio in Supabase Storage and creates the answer row.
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
      transcript: form.get("transcript") ?? "",
    });
    if (!parsed.success) return jsonError(400, "INVALID_FIELDS", "요청 값이 올바르지 않습니다.");
    const f = parsed.data;
    const transcript = f.transcript.replace(/\s+/g, " ").trim();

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
    if (existing && existing.status !== "uploaded" && existing.status !== "stt_failed" && existing.status !== "transcribed") {
      // Already being evaluated or evaluated: the answer can no longer be replaced.
      return NextResponse.json(mode === "mock" ? { answerId: f.answerId, status: existing.status } : { answerId: f.answerId, status: existing.status, transcript: existing.transcript ?? "" });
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
      transcript: transcript || null,
      transcript_edited: false,
      status: transcript ? "transcribed" : "stt_failed",
      error_message: transcript ? null : "음성이 인식되지 않았습니다. 답변을 직접 입력하거나 다시 녹음해 주세요.",
    });
    if (rowError) throw rowError;

    if (mode === "mock") return NextResponse.json({ answerId: f.answerId, status: transcript ? "transcribed" : "stt_failed" });
    return NextResponse.json({ answerId: f.answerId, status: transcript ? "transcribed" : "stt_failed", transcript });
  } catch (err) {
    return handleRouteError(err);
  }
}
