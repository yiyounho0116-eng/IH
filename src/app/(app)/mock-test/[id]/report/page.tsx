import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { MockReport } from "@/features/mock-test/report";
import { QUESTION_TYPE_META, type QuestionType } from "@/features/questions/data";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { EmptyState } from "@/components/layout/empty-state";
import { StatCard } from "@/components/home/stat-card";
import { HorizontalBarChart } from "@/components/progress/charts";
import { ResubmitButton } from "@/components/mock-test/resubmit-button";
import { ScoreBadge } from "@/components/feedback/score-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatDuration } from "@/lib/utils";

async function ReportContent({ params }: { params: PageProps<"/mock-test/[id]/report">["params"] }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: test } = await supabase.from("mock_tests").select("*").eq("id", id).maybeSingle();
  if (!test) notFound();
  if (test.status === "in_progress") redirect(`/mock-test/${id}`);
  const report = test.report as unknown as MockReport | null;

  const back = (
    <Link href="/mock-test" className="text-muted-foreground mb-3 inline-flex items-center gap-1 text-sm hover:underline">
      <ChevronLeft className="size-4" /> 모의고사
    </Link>
  );

  if (!report) {
    return (
      <>
        {back}
        <EmptyState title="리포트가 아직 없어요" description={test.error_message ?? "평가가 끝나지 않았습니다. 다시 제출해 주세요."} action={<ResubmitButton testId={id} label="평가 다시 시도" />} />
      </>
    );
  }

  const failed = report.per_question.filter((q) => q.status === "failed").length;

  return (
    <>
      {back}
      <PageHeader title="모의고사 종합 리포트" description={`${formatDateTime(test.started_at)} 응시 · 난이도 ${test.difficulty}단계`} actions={failed > 0 ? <ResubmitButton testId={id} /> : undefined} />
      <Alert variant="info" className="mb-4">
        <AlertDescription>{report.disclaimer} 점수는 학습용 AI 추정치입니다.</AlertDescription>
      </Alert>
      {test.error_message && (
        <Alert variant="warning" className="mb-4">
          <AlertDescription>{test.error_message}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="전체 평균 점수" value={report.average_score != null ? `${report.average_score}점` : "-"} sub={`평가 ${report.evaluated} / 응답 ${report.answered} / 전체 ${report.total_questions}문항`} />
        <StatCard title="강한 유형" value={report.strongest_type ?? "-"} />
        <StatCard title="약한 유형" value={report.weakest_type ?? "-"} />
        <StatCard title="가장 취약한 질문" value={report.weakest_question ? `Q${report.weakest_question.index + 1} · ${report.weakest_question.total}점` : "-"} sub={report.weakest_question?.questionText} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>유형별 평균</CardTitle>
          </CardHeader>
          <CardContent>
            {report.by_type.length ? (
              <HorizontalBarChart data={report.by_type.map((t) => ({ label: t.label, value: t.average, lines: [`평균 ${t.average}점`, `${t.count}문항`] }))} max={100} />
            ) : (
              <p className="text-muted-foreground text-sm">평가된 답변이 없습니다.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>답변 시간 분포</CardTitle>
            <CardDescription>문항별 녹음 길이</CardDescription>
          </CardHeader>
          <CardContent>
            <HorizontalBarChart data={report.duration_buckets.map((b) => ({ label: b.label, value: b.count, lines: [`${b.count}문항`] }))} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>항목별 점수</CardTitle>
            <CardDescription>만점 대비 평균 비율</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {report.category_percent.map((c) => (
                <li key={c.key} className="flex justify-between">
                  <span>{c.label}</span>
                  <span className="font-medium tabular-nums">{c.percent}%</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>다음 모의고사 전 추천 훈련</CardTitle>
          </CardHeader>
          <CardContent>
            {report.recommendations.length ? (
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                {report.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ol>
            ) : (
              <p className="text-muted-foreground text-sm">반복된 취약점이 없습니다.</p>
            )}
            {report.repeated_weaknesses.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1">
                {report.repeated_weaknesses.map((w) => (
                  <Badge key={w.tag} variant="warning">{w.label} · {w.count}문항</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>반복적인 문법 오류</CardTitle>
        </CardHeader>
        <CardContent>
          {report.repeated_grammar.length ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {report.repeated_grammar.map((g, i) => (
                <li key={i} className="rounded-md border p-3 text-sm">
                  <p className="text-muted-foreground text-xs">Q{g.questionIndex + 1}</p>
                  <p className="text-muted-foreground line-through decoration-red-400">{g.original}</p>
                  <p className="font-medium">{g.corrected}</p>
                  <p className="text-muted-foreground text-xs">{g.explanation}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">기록된 문법 오류가 없습니다.</p>
          )}
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>질문별 평가 결과</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {report.per_question.map((q) => (
              <li key={q.index} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="text-muted-foreground w-8 shrink-0">Q{q.index + 1}</span>
                {q.total != null ? <ScoreBadge score={q.total} /> : <Badge variant="outline">{q.status === "skipped" ? "미응답" : "평가 실패"}</Badge>}
                <span className="min-w-0 flex-1">
                  {q.answerId && q.total != null ? (
                    <Link href={`/feedback/${q.answerId}`} className="line-clamp-1 hover:underline">{q.questionText}</Link>
                  ) : (
                    <span className="line-clamp-1">{q.questionText}</span>
                  )}
                  <span className="text-muted-foreground text-xs">{QUESTION_TYPE_META[q.questionType as QuestionType]?.ko ?? q.questionType}{q.durationSec != null ? ` · ${formatDuration(q.durationSec)}` : ""}</span>
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}

export default function MockReportPage({ params }: PageProps<"/mock-test/[id]/report">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReportContent params={params} />
    </Suspense>
  );
}
