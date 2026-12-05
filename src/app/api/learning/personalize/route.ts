import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { generatePersonalized } from "@/features/learning/personalize";
import { PersonalizeInputSchema } from "@/features/learning/personalize-schema";
import type { Json } from "@/types/database";

export const maxDuration = 120;

/** Turns the learner's Korean description of their own experience into study sentences. */
export async function POST(request: Request) {
  try {
    const parsed = PersonalizeInputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError(400, "INVALID_BODY", parsed.error.issues[0]?.message ?? "요청 값이 올바르지 않습니다.");
    const { supabase } = await requireUser();
    const { experience, templateId } = parsed.data;
    const { result, model } = await generatePersonalized(experience, templateId);

    const id = crypto.randomUUID();
    const { error } = await supabase.from("learning_items").insert({
      kind: "generation",
      item_id: id,
      completed: true,
      data: { experience, templateId: templateId ?? null, model, result } as unknown as Json,
    });
    if (error) console.error("[learning] save generation", error.message);
    return NextResponse.json({ id, result, saved: !error });
  } catch (err) {
    return handleRouteError(err);
  }
}
