import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { getQuestion } from "@/features/questions/data";
import { generateScript } from "@/features/learning/script";
import { ScriptInputSchema } from "@/features/learning/script-schema";
import type { Json } from "@/types/database";

export const maxDuration = 120;

/** Mixed English/Korean written answer → IH-level script, saved as "내 스크립트". */
export async function POST(request: Request) {
  try {
    const parsed = ScriptInputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError(400, "INVALID_BODY", parsed.error.issues[0]?.message ?? "요청 값이 올바르지 않습니다.");
    const question = getQuestion(parsed.data.questionId);
    if (!question) return jsonError(400, "UNKNOWN_QUESTION", "알 수 없는 질문입니다.");
    const { supabase } = await requireUser();
    const { result, model } = await generateScript(question, parsed.data.draft);

    const id = crypto.randomUUID();
    let saved = false;
    if (result.script.length > 0) {
      const { error } = await supabase.from("learning_items").insert({
        kind: "generation",
        item_id: id,
        completed: true,
        data: { type: "script", questionId: question.id, draft: parsed.data.draft, model, result } as unknown as Json,
      });
      if (error) console.error("[learning] save script", error.message);
      saved = !error;
    }
    return NextResponse.json({ id, result, saved });
  } catch (err) {
    return handleRouteError(err);
  }
}
