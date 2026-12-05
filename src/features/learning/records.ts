import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { dbFail } from "@/features/data/records";
import type { LearningItem, LearningKind } from "./progress";
import type { Personalized } from "./personalize-schema";

/** All Learning Mode records of the signed-in user (RLS limits rows to the owner). */
export async function loadLearningItems(supabase: ServerSupabase): Promise<LearningItem[]> {
  const { data, error } = await supabase
    .from("learning_items")
    .select("kind, item_id, completed, memorized, needs_review, last_step, data, updated_at")
    .neq("kind", "generation")
    .order("updated_at", { ascending: false })
    .limit(1000);
  if (error) dbFail(error);
  return (data ?? []).map((r) => ({
    kind: r.kind as LearningKind,
    itemId: r.item_id,
    completed: r.completed,
    memorized: r.memorized,
    needsReview: r.needs_review,
    lastStep: r.last_step,
    data: r.data,
    updatedAt: r.updated_at,
  }));
}

export type SavedGeneration = { id: string; experience: string; templateId: string | null; result: Personalized; createdAt: string };

export async function loadGenerations(supabase: ServerSupabase, limit = 10): Promise<SavedGeneration[]> {
  const { data, error } = await supabase
    .from("learning_items")
    .select("item_id, data, created_at")
    .eq("kind", "generation")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) dbFail(error);
  return (data ?? []).flatMap((r) => {
    const d = r.data as { experience?: string; templateId?: string | null; result?: Personalized } | null;
    return d?.result ? [{ id: r.item_id, experience: d.experience ?? "", templateId: d.templateId ?? null, result: d.result, createdAt: r.created_at }] : [];
  });
}
