import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { getOwnAnswer, RECORDINGS_BUCKET } from "@/features/data/pipeline";

/** Short-lived signed URL for playing back the user's own recording. */
export async function GET(_req: Request, ctx: RouteContext<"/api/answers/[id]/audio">) {
  try {
    const { id } = await ctx.params;
    if (!z.uuid().safeParse(id).success) return jsonError(400, "INVALID_ID", "잘못된 답변 ID입니다.");
    const { supabase } = await requireUser();
    const answer = await getOwnAnswer(supabase, id);
    if (!answer.audio_path) return jsonError(404, "NO_AUDIO", "녹음 파일이 없습니다.");
    const { data, error } = await supabase.storage.from(RECORDINGS_BUCKET).createSignedUrl(answer.audio_path, 600);
    if (error || !data) return jsonError(502, "SIGN_FAILED", "재생 링크를 만들지 못했습니다.");
    return NextResponse.json({ url: data.signedUrl });
  } catch (err) {
    return handleRouteError(err);
  }
}
