import "server-only";
import type { ServerSupabase } from "@/lib/supabase/server";
import { dbFail } from "@/features/data/records";
import type { LearningItem, LearningKind } from "./progress";
import type { Personalized } from "./personalize-schema";
import { cleanScript, type ScriptResult } from "./script-schema";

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

async function loadRawGenerations(supabase: ServerSupabase, type: "script" | "personalize", questionId?: string) {
  let q = supabase.from("learning_items").select("item_id, data, created_at").eq("kind", "generation");
  q = type === "script" ? q.eq("data->>type", "script") : q.is("data->>type", null);
  if (questionId) q = q.eq("data->>questionId", questionId);
  const { data, error } = await q.order("created_at", { ascending: false }).limit(50);
  if (error) dbFail(error);
  return data ?? [];
}

export async function loadGenerations(supabase: ServerSupabase, limit = 10): Promise<SavedGeneration[]> {
  const rows = await loadRawGenerations(supabase, "personalize");
  return rows
    .flatMap((r) => {
      const d = r.data as { experience?: string; templateId?: string | null; result?: Personalized } | null;
      return d?.result ? [{ id: r.item_id, experience: d.experience ?? "", templateId: d.templateId ?? null, result: d.result, createdAt: r.created_at }] : [];
    })
    .slice(0, limit);
}

export type SavedScript = { id: string; questionId: string; draft: string; result: ScriptResult; createdAt: string };

/** Saved "내 스크립트" entries, newest first (optionally for one question). */
export async function loadScripts(supabase: ServerSupabase, opts: { questionId?: string; limit?: number } = {}): Promise<SavedScript[]> {
  const rows = await loadRawGenerations(supabase, "script", opts.questionId);
  return rows
    .flatMap((r) => {
      const d = r.data as { questionId?: string; draft?: string; result?: ScriptResult } | null;
      return d?.result && d.questionId ? [{ id: r.item_id, questionId: d.questionId, draft: d.draft ?? "", result: cleanScript(d.result), createdAt: r.created_at }] : [];
    })
    .slice(0, opts.limit ?? 20);
}
