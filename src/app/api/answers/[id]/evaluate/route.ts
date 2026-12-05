import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { evaluateStoredAnswer, getOwnAnswer } from "@/features/data/pipeline";

export const maxDuration = 120;

const BodySchema = z.object({ transcript: z.string().min(1).max(6000).optional() });

/** Evaluate a confirmed transcript with the AI engine and save the result. */
export async function POST(request: Request, ctx: RouteContext<"/api/answers/[id]/evaluate">) {
  try {
    const { id } = await ctx.params;
    if (!z.uuid().safeParse(id).success) return jsonError(400, "INVALID_ID", "잘못된 답변 ID입니다.");
    const body = BodySchema.safeParse(await request.json().catch(() => ({})));
    if (!body.success) return jsonError(400, "INVALID_BODY", "요청 값이 올바르지 않습니다.");

    const { supabase, user } = await requireUser();
    const answer = await getOwnAnswer(supabase, id);
    if (answer.mode === "mock") {
      const { data: test } = await supabase.from("mock_tests").select("status").eq("id", answer.mock_test_id!).maybeSingle();
      if (test?.status === "in_progress") {
        return jsonError(409, "MOCK_IN_PROGRESS", "실전 모드에서는 시험이 끝나기 전에 평가를 볼 수 없습니다.");
      }
    }
    const { evaluationId, result } = await evaluateStoredAnswer(supabase, user.id, id, {
      transcript: answer.mode === "mock" ? undefined : body.data.transcript,
    });
    return NextResponse.json({ answerId: id, evaluationId, result });
  } catch (err) {
    return handleRouteError(err);
  }
}
