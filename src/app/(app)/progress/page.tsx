import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { loadAnswerRecords, loadEvalRecords, loadFeedbackList } from "@/features/data/records";
import { categoryAverages, dailyScores, MIN_RECORDS_FOR_IMPROVEMENT, mostImproved, typeAverages, weeklyVolume } from "@/features/analytics/progress";
import { HALF_LIFE_DAYS, retryOutcomes, weaknessStats } from "@/features/analytics/weakness";
import { WEAKNESS_META } from "@/features/evaluation/weakness";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { EmptyState } from "@/components/layout/empty-state";
import { FeedbackList } from "@/components/feedback/feedback-list";
import { DailyScoreChart, HorizontalBarChart, WeeklyVolumeChart } from "@/components/progress/charts";
import { StatCard } from "@/components/home/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getQuestion } from "@/features/questions/data";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Progress" };

async function ProgressContent() {
  const supabase = await createClient();
  const [records, answers, recent] = await Promise.all([loadEvalRecords(supabase), loadAnswerRecords(supabase), loadFeedbackList(supabase, { limit: 10 })]);
  const now = new Date();

  if (!answers.length) {
    return (
      <>
        <PageHeader title="학습 분석" description="모든 수치는 실제 녹음과 AI 평가 기록으로만 계산합니다." />
        <EmptyState title="아직 학습 기록이 없어요" description="답변을 녹음하고 평가받으면 점수 변화, 유형별 숙련도, 반복 오류가 여기에 나타납니다." action={<Button asChild size="sm"><Link href="/practice">첫 답변 녹음하기</Link></Button>} />
      </>
    );
  }

  const daily = dailyScores(records, now);
  const volume = weeklyVolume(answers, now);
  const types = typeAverages(records);
  const categories = categoryAverages(records);
  const weaknesses = weaknessStats(records, now).filter((w) => w.count > 0);
  const improved = mostImproved(records);
  const retries = retryOutcomes(records);
  const retryCount = records.filter((r) => r.retryOf).length;
  const weekMinutes = Math.round(volume.reduce((s, d) => s + d.minutes, 0) * 10) / 10;
  const weekAnswers = volume.reduce((s, d) => s + d.answers, 0);
  const has7dScores = daily.some((d) => d.average !== null);

  return (
    <>
      <PageHeader title="학습 분석" description={`실제 학습 기록 ${answers.length}건, 평가 ${records.length}건 기준. 취약점은 최근 답변일수록 가중치가 큽니다(반감기 ${HALF_LIFE_DAYS}일).`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="최근 7일 학습량" value={`${weekMinutes}분`} sub={`답변 ${weekAnswers}개`} />
        <StatCard title="평균 점수 (전체)" value={records.length ? `${Math.round(records.reduce((s, r) => s + r.total, 0) / records.length)}점` : "-"} sub={`평가 ${records.length}건 · 학습용 추정치`} />
        <StatCard
          title="가장 많이 개선된 항목"
          value={improved ? improved.label : <span className="text-muted-foreground text-base font-normal">{records.length < MIN_RECORDS_FOR_IMPROVEMENT ? "데이터 부족" : "개선 항목 없음"}</span>}
          sub={improved ? `${improved.beforePct}% → ${improved.afterPct}% (이전 절반 대비 최근 절반)` : `평가 ${MIN_RECORDS_FOR_IMPROVEMENT}건 이상부터 계산합니다`}
        />
        <StatCard title="재훈련 횟수" value={`${retryCount}회`} sub="피드백에서 '다시 녹음하기'로 평가받은 답변" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>최근 7일 평가 점수</CardTitle>
            <CardDescription>하루 평균 총점 (100점 만점)</CardDescription>
          </CardHeader>
          <CardContent>{has7dScores ? <DailyScoreChart data={daily} /> : <EmptyState title="최근 7일 동안 평가가 없어요" className="py-12" />}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>주간 학습량</CardTitle>
            <CardDescription>하루 말하기 시간 (녹음 길이 합계)</CardDescription>
          </CardHeader>
          <CardContent>
            <WeeklyVolumeChart data={volume} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>유형별 숙련도</CardTitle>
            <CardDescription>질문 유형별 평균 총점</CardDescription>
          </CardHeader>
          <CardContent>
            {types.length ? (
              <HorizontalBarChart data={types.map((t) => ({ label: t.label, value: t.average, lines: [`평균 ${t.average}점`, `평가 ${t.count}건`] }))} max={100} />
            ) : (
              <EmptyState title="평가된 답변이 없어요" className="py-12" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>취약점 발생 빈도</CardTitle>
            <CardDescription>항목별로 지적된 답변 수</CardDescription>
          </CardHeader>
          <CardContent>
            {weaknesses.length ? (
              <HorizontalBarChart data={weaknesses.map((w) => ({ label: w.label, value: w.count, lines: [`${w.count}개 답변에서 발견`, `최근 가중 점수 ${w.weightedScore}`] }))} />
            ) : (
              <EmptyState title="기록된 취약점이 없어요" className="py-12" />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>반복 오류 분석</CardTitle>
            <CardDescription>가중 점수 순. 1위 항목이 다음 추천 질문에 반영됩니다.</CardDescription>
          </CardHeader>
          <CardContent>
            {weaknesses.length ? (
              <ol className="space-y-3">
                {weaknesses.slice(0, 5).map((w, i) => (
                  <li key={w.tag} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{i + 1}. {w.label} <span className="text-muted-foreground font-normal">· {w.count}회 · 마지막 {w.lastSeen ? formatDateTime(w.lastSeen) : "-"}</span></p>
                      <p className="text-muted-foreground text-xs">{WEAKNESS_META[w.tag].drill}</p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/practice/${WEAKNESS_META[w.tag].practiceTypes[0]}`}>관련 질문 연습</Link>
                    </Button>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState title="아직 반복 오류가 없어요" className="py-8" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>항목별 평균</CardTitle>
            <CardDescription>만점 대비 비율</CardDescription>
          </CardHeader>
          <CardContent>
            {records.length ? (
              <ul className="space-y-2 text-sm">
                {categories.map((c) => (
                  <li key={c.key} className="flex items-center justify-between">
                    <span>{c.label}</span>
                    <span className="font-medium tabular-nums">{c.percent}%</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">평가 기록이 없습니다.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>재훈련 결과</CardTitle>
          <CardDescription>같은 질문을 다시 녹음했을 때 이전 답변의 취약점이 사라졌는지 비교합니다.</CardDescription>
        </CardHeader>
        <CardContent>
          {retries.length ? (
            <ul className="divide-y">
              {retries.slice(0, 8).map((r) => (
                <li key={r.answerId} className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <Link href={`/feedback/${r.answerId}`} className="block truncate hover:underline">{getQuestion(r.questionId)?.text ?? r.questionId}</Link>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {r.resolved.map((t) => <Badge key={t} variant="success">개선 · {WEAKNESS_META[t].label}</Badge>)}
                      {r.persisted.map((t) => <Badge key={t} variant="warning">반복 · {WEAKNESS_META[t].label}</Badge>)}
                      {r.appeared.map((t) => <Badge key={t} variant="outline">새로 발견 · {WEAKNESS_META[t].label}</Badge>)}
                    </div>
                  </div>
                  <span className={r.scoreDelta >= 0 ? "text-primary font-medium tabular-nums" : "text-warning font-medium tabular-nums"}>
                    {r.scoreDelta >= 0 ? "+" : ""}{r.scoreDelta}점
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="재훈련 기록이 없어요" description="피드백 화면의 '다시 녹음하기'로 같은 질문에 다시 답하면 개선 여부가 표시됩니다." className="py-8" />
          )}
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>최근 학습 기록</CardTitle>
        </CardHeader>
        <CardContent>{recent.length ? <FeedbackList items={recent} /> : <p className="text-muted-foreground text-sm">평가된 답변이 없습니다.</p>}</CardContent>
      </Card>
    </>
  );
}

export default function ProgressPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProgressContent />
    </Suspense>
  );
}
