import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { isOpenAIConfigured } from "@/lib/server/env";
import { evaluateStoredAnswer, transcribeStoredAnswer } from "@/features/data/pipeline";
import { buildMockReport, type MockAnswerForReport } from "@/features/mock-test/report";
import type { MockQuestion } from "@/features/mock-test/build";
import type { EvaluationResult } from "@/features/evaluation/schema";
import type { Json } from "@/types/database";

export const maxDuration = 300;

async function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, async () => {
    while (queue.length) await fn(queue.shift()!);
  }));
}

/**
 * Ends the mock test, evaluates every answer and stores the final report.
 * Safe to call again: already evaluated answers are reused.
 */
export async function POST(_req: Request, ctx: RouteContext<"/api/mock-tests/[id]/submit">) {
  try {
    const { id } = await ctx.params;
    if (!z.uuid().safeParse(id).success) return jsonError(400, "INVALID_ID", "잘못된 모의고사 ID입니다.");
    const { supabase, user } = await requireUser();
    const { data: test, error } = await supabase.from("mock_tests").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!test) return jsonError(404, "NOT_FOUND", "모의고사를 찾을 수 없습니다.");
    if (test.status === "completed" && test.report) return NextResponse.json({ id, status: "completed" });
    if (!isOpenAIConfigured()) return jsonError(503, "OPENAI_NOT_CONFIGURED", "서버에 OpenAI API 키가 없어 평가할 수 없습니다. 답변은 저장되어 있습니다.");

    await supabase.from("mock_tests").update({ status: "evaluating", submitted_at: test.submitted_at ?? new Date().toISOString(), error_message: null }).eq("id", id);

    const { data: answers, error: aErr } = await supabase
      .from("answers")
      .select("id, status, question_index, duration_sec, evaluations(result)")
      .eq("mock_test_id", id);
    if (aErr) throw aErr;

    const results = new Map<string, EvaluationResult>();
    const failures: string[] = [];
    await mapLimit(answers ?? [], 3, async (a) => {
      try {
        const existing = (a.evaluations as unknown as { result: EvaluationResult } | null)?.result;
        if (existing) {
          results.set(a.id, existing);
          return;
        }
        if (a.status === "uploaded" || a.status === "stt_failed") await transcribeStoredAnswer(supabase, a.id);
        const { result } = await evaluateStoredAnswer(supabase, user.id, a.id);
        results.set(a.id, result);
      } catch (err) {
        console.error("[mock submit]", a.id, err instanceof Error ? err.message : err);
        failures.push(a.id);
      }
    });

    const questions = test.questions as unknown as MockQuestion[];
    const byIndex = new Map((answers ?? []).map((a) => [a.question_index, a]));
    const items: MockAnswerForReport[] = questions.map((q, index) => {
      const a = byIndex.get(index);
      return {
        index,
        answerId: a?.id ?? null,
        questionId: q.id,
        questionType: q.type,
        questionText: q.text,
        durationSec: a?.duration_sec != null ? Number(a.duration_sec) : null,
        result: a ? results.get(a.id) ?? null : null,
        status: a ? (results.has(a.id) ? "evaluated" : "failed") : "skipped",
      };
    });
    const report = buildMockReport(items);
    const status = failures.length && !results.size ? "failed" : "completed";
    await supabase
      .from("mock_tests")
      .update({
        status,
        report: report as unknown as Json,
        completed_at: new Date().toISOString(),
        error_message: failures.length ? `${failures.length}개 답변 평가 실패. 다시 제출하면 실패한 답변만 재시도합니다.` : null,
      })
      .eq("id", id);
    return NextResponse.json({ id, status, failed: failures.length });
  } catch (err) {
    return handleRouteError(err);
  }
}
