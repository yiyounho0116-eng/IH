import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { handleRouteError, jsonError } from "@/lib/server/http";
import { buildMockTest } from "@/features/mock-test/build";
import { SURVEY_TOPICS } from "@/features/questions/data";

const BodySchema = z.object({
  difficulty: z.number().int().min(1).max(6),
  surveyTopics: z.array(z.enum(SURVEY_TOPICS.map((t) => t.id) as [string, ...string[]])).min(2).max(SURVEY_TOPICS.length),
});

/** Create a new mock test with a generated 15-question set. */
export async function POST(request: Request) {
  try {
    const body = BodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return jsonError(400, "INVALID_BODY", "서베이 주제를 2개 이상 선택하고 난이도를 지정해 주세요.");
    const { supabase, user } = await requireUser();
    const questions = buildMockTest({ difficulty: body.data.difficulty, surveyTopics: body.data.surveyTopics });
    const { data, error } = await supabase
      .from("mock_tests")
      .insert({ user_id: user.id, difficulty: body.data.difficulty, survey_topics: body.data.surveyTopics, questions })
      .select("id")
      .single();
    if (error) throw error;
    return NextResponse.json({ id: data.id });
  } catch (err) {
    return handleRouteError(err);
  }
}
