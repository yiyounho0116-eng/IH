import { connection, NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError } from "@/lib/server/http";

/** Download all of the user's learning data as JSON. */
export async function GET() {
  await connection(); // always per-request, never prerendered
  try {
    const { supabase, user } = await requireUser();
    const [profile, answers, evaluations, mockTests, learning] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      supabase.from("answers").select("*").order("created_at"),
      supabase.from("evaluations").select("*").order("created_at"),
      supabase.from("mock_tests").select("*").order("started_at"),
      supabase.from("learning_items").select("*").order("created_at"),
    ]);
    const body = {
      exported_at: new Date().toISOString(),
      profile: profile.data,
      answers: answers.data ?? [],
      evaluations: evaluations.data ?? [],
      mock_tests: mockTests.data ?? [],
      learning_items: learning.data ?? [],
    };
    return new NextResponse(JSON.stringify(body, null, 2), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="opic-ih-master-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
