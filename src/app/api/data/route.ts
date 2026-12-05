import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { RECORDINGS_BUCKET } from "@/features/data/pipeline";

/** Delete all learning records and recordings of the user (profile settings are kept). */
export async function DELETE(request: Request) {
  try {
    const { confirm } = await request.json().catch(() => ({ confirm: "" }));
    if (confirm !== "DELETE") return jsonError(400, "CONFIRM_REQUIRED", "확인 문구가 필요합니다.");
    const { supabase, user } = await requireUser();

    const { data: files } = await supabase.storage.from(RECORDINGS_BUCKET).list(user.id, { limit: 1000 });
    if (files?.length) {
      await supabase.storage.from(RECORDINGS_BUCKET).remove(files.map((f) => `${user.id}/${f.name}`));
    }
    // evaluations cascade from answers; answers cascade from mock tests
    const r1 = await supabase.from("answers").delete().eq("user_id", user.id);
    const r2 = await supabase.from("mock_tests").delete().eq("user_id", user.id);
    if (r1.error || r2.error) throw r1.error ?? r2.error;
    return NextResponse.json({ ok: true, removedFiles: files?.length ?? 0 });
  } catch (err) {
    return handleRouteError(err);
  }
}
