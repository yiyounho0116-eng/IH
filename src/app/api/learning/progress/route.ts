import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { getExpression, getLesson } from "@/features/learning/catalog";
import type { Json } from "@/types/database";

const BodySchema = z.object({
  kind: z.enum(["unit", "template", "expression", "sentence"]),
  itemId: z.string().min(1).max(200),
  completed: z.boolean().optional(),
  memorized: z.boolean().optional(),
  needsReview: z.boolean().optional(),
  lastStep: z.number().int().min(0).max(20).optional(),
  sentence: z.object({ en: z.string().min(1).max(400), ko: z.string().max(400), source: z.string().max(80) }).optional(),
});

/** Save Learning Mode progress for one item (upsert, only the given fields change). */
export async function POST(request: Request) {
  try {
    const body = BodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return jsonError(400, "INVALID_BODY", "요청 값이 올바르지 않습니다.");
    const b = body.data;
    if ((b.kind === "unit" || b.kind === "template") && getLesson(b.itemId)?.kind !== b.kind) return jsonError(400, "UNKNOWN_ITEM", "알 수 없는 학습 단원입니다.");
    if (b.kind === "expression" && !getExpression(b.itemId)) return jsonError(400, "UNKNOWN_ITEM", "알 수 없는 표현입니다.");
    if (b.kind === "sentence" && !b.sentence) return jsonError(400, "INVALID_BODY", "저장할 문장이 없습니다.");

    const { supabase, user } = await requireUser();
    const row: Record<string, unknown> = { user_id: user.id, kind: b.kind, item_id: b.itemId };
    if (b.completed !== undefined) row.completed = b.completed;
    if (b.memorized !== undefined) row.memorized = b.memorized;
    if (b.needsReview !== undefined) row.needs_review = b.needsReview;
    if (b.lastStep !== undefined) row.last_step = b.lastStep;
    if (b.sentence) row.data = b.sentence as Json;

    const { data, error } = await supabase
      .from("learning_items")
      .upsert(row as { kind: string; item_id: string; user_id: string }, { onConflict: "user_id,kind,item_id" })
      .select("kind, item_id, completed, memorized, needs_review, last_step")
      .single();
    if (error) throw error;
    return NextResponse.json({ item: data });
  } catch (err) {
    return handleRouteError(err);
  }
}
