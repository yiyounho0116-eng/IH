import "server-only";
import { ApiError } from "@/lib/server/errors";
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
  if (!transcript) throw new ApiError(400, "NO_TRANSCRIPT", "평가할 답변 텍스트가 없습니다. 음성이 인식되지 않았다면 직접 입력하거나 다시 녹음해 주세요.");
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
