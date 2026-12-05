import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { EvaluationResult } from "@/features/evaluation/schema";
import { QUESTION_TYPE_META, type QuestionType } from "@/features/questions/data";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { EmptyState } from "@/components/layout/empty-state";
import { FeedbackDetail } from "@/components/feedback/feedback-detail";
import { PendingAnswer } from "@/components/feedback/pending-answer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

async function DetailContent({ params }: { params: PageProps<"/feedback/[answerId]">["params"] }) {
  const { answerId } = await params;
  if (!z.uuid().safeParse(answerId).success) notFound();
  const supabase = await createClient();
  const { data: answer } = await supabase
    .from("answers")
    .select("*, evaluations(result), mock_tests(status)")
    .eq("id", answerId)
    .maybeSingle();
  if (!answer) notFound();

  const mock = answer.mock_tests as unknown as { status: string } | null;
  if (answer.mode === "mock" && mock?.status === "in_progress") {
    return <EmptyState title="진행 중인 모의고사 답변입니다" description="실전 모드에서는 시험을 마치기 전에 피드백을 볼 수 없습니다." />;
  }
  const result = (answer.evaluations as unknown as { result: EvaluationResult } | null)?.result ?? null;

  return (
    <>
      <Link href={answer.mode === "mock" && answer.mock_test_id ? `/mock-test/${answer.mock_test_id}/report` : "/feedback"} className="text-muted-foreground mb-3 inline-flex items-center gap-1 text-sm hover:underline">
        <ChevronLeft className="size-4" /> {answer.mode === "mock" ? "모의고사 리포트" : "피드백 목록"}
      </Link>
      <Card className="mb-4">
        <CardContent className="space-y-2">
          <div className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-xs">
            <Badge variant="accent">{QUESTION_TYPE_META[answer.question_type as QuestionType]?.label ?? answer.question_type}</Badge>
            {answer.mode === "mock" && <Badge variant="outline">모의고사 {answer.question_index != null ? `Q${answer.question_index + 1}` : ""}</Badge>}
            {answer.retry_of && <Badge variant="secondary">재훈련</Badge>}
            <span>{formatDateTime(answer.created_at)}</span>
          </div>
          <h1 className="text-lg leading-relaxed font-medium">{answer.question_text}</h1>
        </CardContent>
      </Card>
      {result ? (
        <FeedbackDetail
          answerId={answer.id}
          questionId={answer.question_id}
          transcript={answer.transcript ?? ""}
          transcriptEdited={answer.transcript_edited}
          durationSec={answer.duration_sec != null ? Number(answer.duration_sec) : null}
          result={result}
          canRetry
        />
      ) : (
        <PendingAnswer answerId={answer.id} mode={answer.mode} status={answer.status} transcript={answer.transcript} errorMessage={answer.error_message} />
      )}
    </>
  );
}

export default function FeedbackDetailPage({ params }: PageProps<"/feedback/[answerId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DetailContent params={params} />
    </Suspense>
  );
}
