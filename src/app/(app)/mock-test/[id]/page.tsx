import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { MockQuestion } from "@/features/mock-test/build";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { MockRunner } from "@/components/mock-test/mock-runner";

async function RunContent({ params }: { params: PageProps<"/mock-test/[id]">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: test } = await supabase.from("mock_tests").select("id, status, questions, started_at").eq("id", id).maybeSingle();
  if (!test) notFound();
  if (test.status !== "in_progress") redirect(`/mock-test/${id}/report`);
  const { data: answers } = await supabase.from("answers").select("question_index").eq("mock_test_id", id);
  const answered = (answers ?? []).map((a) => a.question_index).filter((i): i is number => i != null);
  return <MockRunner testId={test.id} questions={test.questions as unknown as MockQuestion[]} answeredIndexes={answered} startedAt={test.started_at} />;
}

export default function MockRunPage({ params }: PageProps<"/mock-test/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RunContent params={params} />
    </Suspense>
  );
}
