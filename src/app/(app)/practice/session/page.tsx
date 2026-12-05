import { Suspense } from "react";
import Link from "next/link";
import { z } from "zod";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getQuestion, QUESTION_TYPE_META } from "@/features/questions/data";
import { isAIConfigured } from "@/lib/server/env";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { PracticeFlow } from "@/components/practice/practice-flow";
import { TemplateHint } from "@/components/learning/template-hint";
import { loadScripts } from "@/features/learning/records";

async function SessionContent({ searchParams }: { searchParams: PageProps<"/practice/session">["searchParams"] }) {
  const sp = await searchParams;
  const question = typeof sp.q === "string" ? getQuestion(sp.q) : undefined;
  if (!question) {
    return <EmptyState title="질문을 찾을 수 없어요" action={<Button asChild size="sm"><Link href="/practice">유형 목록으로</Link></Button>} />;
  }

  const supabase = await createClient();
  const [script] = await loadScripts(supabase, { questionId: question.id, limit: 1 });

  let retryOf: { id: string; total: number | null } | null = null;
  if (typeof sp.retryOf === "string" && z.uuid().safeParse(sp.retryOf).success) {
    const { data } = await supabase.from("answers").select("id, question_id, evaluations(total_score)").eq("id", sp.retryOf).maybeSingle();
    if (data && data.question_id === question.id) {
      retryOf = { id: data.id, total: (data.evaluations as unknown as { total_score: number } | null)?.total_score ?? null };
    }
  }

  return (
    <>
      <Link href={question.type === "self_intro" ? "/practice" : `/practice/${question.type}`} className="text-muted-foreground mb-3 inline-flex items-center gap-1 text-sm hover:underline">
        <ChevronLeft className="size-4" /> {QUESTION_TYPE_META[question.type].label} 질문 목록
      </Link>
      <PracticeFlow question={question} retryOf={retryOf} aiAvailable={isAIConfigured()} initialScript={script} templateHint={<TemplateHint type={question.type} />} />
    </>
  );
}

export default function PracticeSessionPage({ searchParams }: PageProps<"/practice/session">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SessionContent searchParams={searchParams} />
    </Suspense>
  );
}
