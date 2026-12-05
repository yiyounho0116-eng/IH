import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { getOwnAnswer, transcribeStoredAnswer } from "@/features/data/pipeline";

export const maxDuration = 60;

/** Retry speech-to-text for an already stored recording. */
export async function POST(_req: Request, ctx: RouteContext<"/api/answers/[id]/transcribe">) {
  try {
    const { id } = await ctx.params;
    if (!z.uuid().safeParse(id).success) return jsonError(400, "INVALID_ID", "잘못된 답변 ID입니다.");
    const { supabase } = await requireUser();
    const answer = await getOwnAnswer(supabase, id);
    const { transcript } = await transcribeStoredAnswer(supabase, id);
    if (answer.mode === "mock") return NextResponse.json({ answerId: id, status: "transcribed" });
    return NextResponse.json({ answerId: id, status: "transcribed", transcript });
  } catch (err) {
    return handleRouteError(err);
  }
}
