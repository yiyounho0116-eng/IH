"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { SURVEY_TOPICS } from "@/features/questions/data";

export type SettingsState = { ok?: boolean; error?: string };

const TOPIC_IDS = SURVEY_TOPICS.map((t) => t.id) as [string, ...string[]];

const Schema = z.object({
  target_grade: z.enum(["IM1", "IM2", "IM3", "IH", "AL"]),
  exam_date: z.union([z.literal(""), z.iso.date()]),
  daily_goal_minutes: z.coerce.number().int().min(5).max(240),
  self_assessment_level: z.coerce.number().int().min(1).max(6),
  survey_topics: z.array(z.enum(TOPIC_IDS)).max(TOPIC_IDS.length),
});

export async function updateSettings(_prev: SettingsState, formData: FormData): Promise<SettingsState> {
  const parsed = Schema.safeParse({
    target_grade: formData.get("target_grade"),
    exam_date: formData.get("exam_date") ?? "",
    daily_goal_minutes: formData.get("daily_goal_minutes"),
    self_assessment_level: formData.get("self_assessment_level"),
    survey_topics: formData.getAll("survey_topics"),
  });
  if (!parsed.success) return { error: "입력값을 확인해 주세요. 학습 목표 시간은 5~240분입니다." };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "로그인이 필요합니다." };
  const { error } = await supabase.from("profiles").upsert({
    id: auth.user.id,
    ...parsed.data,
    exam_date: parsed.data.exam_date || null,
  });
  if (error) return { error: "저장하지 못했습니다. 다시 시도해 주세요." };
  revalidatePath("/", "layout");
  return { ok: true };
}
