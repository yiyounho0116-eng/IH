import "server-only";
import { redirect } from "next/navigation";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { AnswerRecord, EvalRecord } from "@/features/analytics/types";
import type { EvaluationResult } from "@/features/evaluation/schema";
import { isWeaknessTag } from "@/features/evaluation/weakness";

/** Evaluated answers of the signed-in user (RLS limits rows to the owner), newest first. */

/** Tables not created yet (setup SQL not run, or it failed): send the user to setup instructions. */
export function isMissingTableError(error: { code?: string; message?: string }): boolean {
  return error.code === "PGRST205" || error.code === "42P01" || error.code === "42501" || /permission denied for table/i.test(error.message ?? "") || /could not find the table|does not exist/i.test(error.message ?? "");
}

export function dbFail(error: { code?: string; message?: string }): never {
  if (isMissingTableError(error)) redirect("/setup/database");
  console.error("[db]", error.code, error.message);
  throw new Error(`DB ${error.code ?? ""}: ${error.message ?? "query failed"}`);
}

export async function loadEvalRecords(supabase: ServerSupabase, opts: { limit?: number } = {}): Promise<EvalRecord[]> {
  let q = supabase
    .from("evaluations")
    .select("answer_id, created_at, question_type, total_score, fluency, grammar, vocabulary, coherence, content_development, result, answers!inner(question_id, mode, retry_of, duration_sec)")
    .order("created_at", { ascending: false });
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) dbFail(error);
  return (data ?? []).map((row) => {
    const result = row.result as unknown as Partial<EvaluationResult>;
    const answer = row.answers as unknown as { question_id: string; mode: "practice" | "mock"; retry_of: string | null; duration_sec: number | null };
    return {
      answerId: row.answer_id,
      createdAt: row.created_at,
      questionId: answer.question_id,
      questionType: row.question_type,
      mode: answer.mode,
      retryOf: answer.retry_of,
      durationSec: answer.duration_sec != null ? Number(answer.duration_sec) : null,
      total: row.total_score,
      scores: {
        fluency: row.fluency,
        grammar: row.grammar,
        vocabulary: row.vocabulary,
        coherence: row.coherence,
        content_development: row.content_development,
      },
      weaknesses: (result.weaknesses ?? [])
        .filter((w) => isWeaknessTag(w.tag))
        .map((w) => ({ tag: w.tag, severity: w.severity })),
    };
  });
}

export async function loadAnswerRecords(supabase: ServerSupabase, sinceIso?: string): Promise<AnswerRecord[]> {
  let q = supabase.from("answers").select("id, created_at, question_id, duration_sec").order("created_at", { ascending: false });
  if (sinceIso) q = q.gte("created_at", sinceIso);
  const { data, error } = await q;
  if (error) dbFail(error);
  return (data ?? []).map((a) => ({
    id: a.id,
    createdAt: a.created_at,
    questionId: a.question_id,
    durationSec: a.duration_sec != null ? Number(a.duration_sec) : null,
  }));
}

export async function getUserAndProfile(supabase: ServerSupabase) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { user: null, profile: null };
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle();
  if (error) dbFail(error);
  return { user: data.user, profile };
}

export type FeedbackListItem = {
  answerId: string;
  createdAt: string;
  questionType: string;
  questionText: string;
  mode: "practice" | "mock";
  isRetry: boolean;
  total: number;
  confidence: string;
};

export async function loadFeedbackList(supabase: ServerSupabase, opts: { limit?: number; type?: string } = {}): Promise<FeedbackListItem[]> {
  let q = supabase
    .from("evaluations")
    .select("answer_id, created_at, question_type, total_score, confidence, answers!inner(question_text, mode, retry_of)")
    .order("created_at", { ascending: false });
  if (opts.type) q = q.eq("question_type", opts.type);
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) dbFail(error);
  return (data ?? []).map((r) => {
    const a = r.answers as unknown as { question_text: string; mode: "practice" | "mock"; retry_of: string | null };
    return {
      answerId: r.answer_id,
      createdAt: r.created_at,
      questionType: r.question_type,
      questionText: a.question_text,
      mode: a.mode,
      isRetry: Boolean(a.retry_of),
      total: r.total_score,
      confidence: r.confidence,
    };
  });
}

/** Answers recorded but not evaluated yet (practice mode only). */
export async function loadPendingAnswers(supabase: ServerSupabase, limit = 5) {
  const { data, error } = await supabase
    .from("answers")
    .select("id, created_at, question_id, question_text, status, error_message")
    .eq("mode", "practice")
    .neq("status", "evaluated")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) dbFail(error);
  return data ?? [];
}
