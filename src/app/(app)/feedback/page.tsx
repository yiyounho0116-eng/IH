import { Suspense } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { loadFeedbackList, loadPendingAnswers } from "@/features/data/records";
import { QUESTION_TYPES, QUESTION_TYPE_META, isPracticeType } from "@/features/questions/data";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { EmptyState } from "@/components/layout/empty-state";
import { FeedbackList } from "@/components/feedback/feedback-list";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDateTime, cn } from "@/lib/utils";

async function FeedbackContent({ searchParams }: { searchParams: PageProps<"/feedback">["searchParams"] }) {
  const sp = await searchParams;
  const type = typeof sp.type === "string" && (isPracticeType(sp.type) || sp.type === "self_intro") ? sp.type : undefined;
  const supabase = await createClient();
  const [items, pending] = await Promise.all([loadFeedbackList(supabase, { type, limit: 100 }), loadPendingAnswers(supabase)]);

  return (
    <>
      <PageHeader title="피드백" description="AI 평가 결과 목록입니다. 항목을 누르면 상세 피드백을 볼 수 있습니다." />
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="유형 필터">
        {[undefined, ...QUESTION_TYPES].map((t) => (
          <Link
            key={t ?? "all"}
            href={t ? `/feedback?type=${t}` : "/feedback"}
            role="tab"
            aria-selected={type === t}
            className={cn("rounded-md border px-3 py-1.5 text-sm", type === t ? "bg-charcoal border-charcoal text-white" : "hover:bg-muted")}
          >
            {t ? QUESTION_TYPE_META[t].label : "전체"}
          </Link>
        ))}
      </div>

      {pending.length > 0 && !type && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>평가 대기 중인 답변</CardTitle>
            <CardDescription>녹음은 저장되었지만 음성 인식이나 평가가 끝나지 않았습니다.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {pending.map((p) => (
                <li key={p.id}>
                  <Link href={`/feedback/${p.id}`} className="hover:bg-muted flex items-center gap-3 px-1 py-2 text-sm">
                    <span className="text-muted-foreground w-28 shrink-0 text-xs">{formatDateTime(p.created_at)}</span>
                    <span className="min-w-0 flex-1 truncate">{p.question_text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent>
          {items.length ? (
            <FeedbackList items={items} />
          ) : (
            <EmptyState title="평가 결과가 없어요" description="Practice에서 답변을 녹음하고 AI 평가를 받아 보세요." action={<Button asChild size="sm"><Link href="/practice">연습하러 가기</Link></Button>} />
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default function FeedbackPage({ searchParams }: PageProps<"/feedback">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <FeedbackContent searchParams={searchParams} />
    </Suspense>
  );
}
