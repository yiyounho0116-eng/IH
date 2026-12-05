import "server-only";
import { toFile } from "openai";
import { getOpenAI, ApiError } from "@/lib/server/openai";
import { serverEnv } from "@/lib/server/env";
import type { ServerSupabase } from "@/lib/supabase/server";
import { computeTextMetrics } from "@/features/evaluation/text-metrics";
import { evaluateAnswer } from "@/features/evaluation/evaluate";
import type { EvaluationResult } from "@/features/evaluation/schema";
import { isWeaknessTag } from "@/features/evaluation/weakness";
import { topWeaknesses } from "@/features/analytics/weakness";
import type { SpeechMetrics } from "@/features/recording/types";
import type { QuestionType } from "@/features/questions/data";
import type { Json } from "@/types/database";
import { loadEvalRecords } from "./records";

export const RECORDINGS_BUCKET = "recordings";

export async function getOwnAnswer(supabase: ServerSupabase, answerId: string) {
  const { data, error } = await supabase.from("answers").select("*").eq("id", answerId).maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError(404, "NOT_FOUND", "답변을 찾을 수 없습니다.");
  return data;
}

/** Speech-to-text for a stored recording. Updates answer status. */
export async function transcribeStoredAnswer(supabase: ServerSupabase, answerId: string, audio?: Blob) {
  const answer = await getOwnAnswer(supabase, answerId);
  if (!answer.audio_path) throw new ApiError(400, "NO_AUDIO", "저장된 녹음 파일이 없습니다.");

  await supabase.from("answers").update({ status: "transcribing", error_message: null }).eq("id", answerId);
  try {
    let blob = audio;
    if (!blob) {
      const { data, error } = await supabase.storage.from(RECORDINGS_BUCKET).download(answer.audio_path);
      if (error || !data) throw new ApiError(502, "STORAGE_DOWNLOAD_FAILED", "저장된 녹음 파일을 불러오지 못했습니다.");
      blob = data;
    }
    const openai = getOpenAI();
    const filename = answer.audio_path.split("/").pop() ?? "answer.webm";
    const file = await toFile(blob, filename, { type: answer.mime_type ?? "audio/webm" });
    const result = await openai.audio.transcriptions.create({
      file,
      model: serverEnv.transcribeModel,
      language: "en",
      prompt: `A Korean learner of English is answering this speaking-test question: "${answer.question_text}". Transcribe exactly what is said, keeping grammar mistakes, repetitions and fillers such as um and uh. Do not correct the speaker.`,
    });
    const transcript = (result.text ?? "").trim();
    if (!transcript) throw new ApiError(422, "EMPTY_TRANSCRIPT", "음성에서 영어 발화를 인식하지 못했습니다. 마이크와 녹음 상태를 확인하고 다시 녹음해 주세요.");
    await supabase.from("answers").update({ status: "transcribed", transcript, transcript_edited: false }).eq("id", answerId);
    return { transcript };
  } catch (err) {
    const message = err instanceof ApiError ? err.message : "음성 인식에 실패했습니다.";
    await supabase.from("answers").update({ status: "stt_failed", error_message: message }).eq("id", answerId);
    throw err;
  }
}

/** Evaluate a transcribed answer and store the result. */
export async function evaluateStoredAnswer(
  supabase: ServerSupabase,
  userId: string,
  answerId: string,
  opts: { transcript?: string } = {},
): Promise<{ evaluationId: string; result: EvaluationResult }> {
  const answer = await getOwnAnswer(supabase, answerId);
  let transcript = answer.transcript ?? "";
  if (opts.transcript != null) {
    const edited = opts.transcript.trim();
    if (edited !== transcript) {
      transcript = edited;
      await supabase.from("answers").update({ transcript, transcript_edited: true }).eq("id", answerId);
    }
  }
  if (!transcript) throw new ApiError(400, "NO_TRANSCRIPT", "평가할 전사문이 없습니다. 먼저 음성 인식을 완료해 주세요.");
  if (transcript.length > 6000) throw new ApiError(400, "TRANSCRIPT_TOO_LONG", "전사문이 너무 깁니다.");

  await supabase.from("answers").update({ status: "evaluating", error_message: null }).eq("id", answerId);
  try {
    const [{ data: profile }, history] = await Promise.all([
      supabase.from("profiles").select("target_grade").eq("id", userId).maybeSingle(),
      loadEvalRecords(supabase, { limit: 30 }),
    ]);
    const previous = topWeaknesses(history.filter((r) => r.answerId !== answerId), 3).map((s) => s.tag);
    const durationSec = answer.duration_sec != null ? Number(answer.duration_sec) : null;
    const speechMetrics = (answer.speech_metrics as SpeechMetrics | null) ?? null;
    const textMetrics = computeTextMetrics(transcript, durationSec);

    const { result, model } = await evaluateAnswer({
      questionType: answer.question_type as QuestionType,
      questionText: answer.question_text,
      transcript,
      durationSec,
      speechMetrics,
      textMetrics,
      previousWeaknesses: previous,
      targetGrade: profile?.target_grade ?? "IH",
    });

    const row = {
      answer_id: answerId,
      user_id: userId,
      question_type: answer.question_type,
      model,
      schema_version: result.schema_version,
      total_score: result.total_score,
      fluency: result.scores.fluency,
      grammar: result.scores.grammar,
      vocabulary: result.scores.vocabulary,
      coherence: result.scores.coherence,
      content_development: result.scores.content_development,
      confidence: result.confidence.level,
      weakness_tags: [...new Set(result.weaknesses.map((w) => w.tag).filter(isWeaknessTag))],
      result: result as unknown as NonNullable<Json>,
    };
    const { data: saved, error } = await supabase
      .from("evaluations")
      .upsert(row, { onConflict: "answer_id" })
      .select("id")
      .single();
    if (error) throw error;
    await supabase.from("answers").update({ status: "evaluated" }).eq("id", answerId);
    return { evaluationId: saved.id, result };
  } catch (err) {
    const message = err instanceof ApiError ? err.message : "AI 평가에 실패했습니다.";
    await supabase.from("answers").update({ status: "eval_failed", error_message: message }).eq("id", answerId);
    throw err;
  }
}
