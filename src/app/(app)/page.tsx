import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Target } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getUserAndProfile, loadAnswerRecords, loadEvalRecords, loadFeedbackList } from "@/features/data/records";
import { bankCoverage, minutesOn } from "@/features/analytics/progress";
import { recommendQuestions, topWeaknesses } from "@/features/analytics/weakness";
import { WEAKNESS_META } from "@/features/evaluation/weakness";
import { QUESTION_TYPE_META, topicLabel } from "@/features/questions/data";
import { daysUntil, formatDate, toDateKey } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { EmptyState } from "@/components/layout/empty-state";
import { StatCard } from "@/components/home/stat-card";
import { FeedbackList } from "@/components/feedback/feedback-list";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

async function HomeContent() {
  const supabase = await createClient();
  const { profile } = await getUserAndProfile(supabase);
  const [records, answers, recent] = await Promise.all([
    loadEvalRecords(supabase, { limit: 200 }),
    loadAnswerRecords(supabase),
    loadFeedbackList(supabase, { limit: 5 }),
  ]);
  const now = new Date();
  const today = toDateKey(now);
  const coverage = bankCoverage(answers.map((a) => a.questionId));
  const todayMinutes = minutesOn(answers, today);
  const goal = profile?.daily_goal_minutes ?? 20;
  const weaknesses = topWeaknesses(records, 3, now);
  const answeredAt = new Map<string, string>();
  for (const a of answers) if (!answeredAt.has(a.questionId)) answeredAt.set(a.questionId, a.createdAt);
  const [recommended] = recommendQuestions(weaknesses[0]?.tag ?? null, answeredAt, {
    surveyTopics: profile?.survey_topics ?? [],
    limit: 1,
    seed: today,
  });
  const dday = profile?.exam_date ? daysUntil(profile.exam_date, now) : null;

  return (
    <>
      <PageHeader
        title="오늘의 학습"
        description="실제 녹음과 AI 평가 기록만으로 계산합니다."
        actions={
          <>
            <Button asChild>
              <Link href={recommended ? `/practice/session?q=${recommended.id}` : "/practice"}>
                학습 시작 <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/mock-test">실전 모의고사</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="목표 등급" value={<span className="flex items-center gap-2"><Target className="text-primary size-5" />{profile?.target_grade ?? "IH"}</span>} sub={<Link href="/settings" className="hover:underline">설정에서 변경</Link>} />
        <StatCard
          title="시험 예정일"
          value={
            dday === null ? (
              <span className="text-muted-foreground text-base font-normal">미설정</span>
            ) : (
              <span className="flex items-center gap-2"><CalendarDays className="text-primary size-5" />{dday > 0 ? `D-${dday}` : dday === 0 ? "D-Day" : `D+${-dday}`}</span>
            )
          }
          sub={profile?.exam_date ? formatDate(profile.exam_date) : <Link href="/settings" className="hover:underline">시험일 설정하기</Link>}
        />
        <StatCard title="전체 학습 진도율" value={`${coverage.percent}%`} sub={`연습 문항 ${coverage.total}개 중 ${coverage.done}개 답변`}>
          <Progress value={coverage.percent} aria-label="전체 학습 진도율" />
        </StatCard>
        <StatCard title="오늘 말하기 시간" value={`${todayMinutes}분`} sub={`일일 목표 ${goal}분`}>
          <Progress value={(todayMinutes / goal) * 100} aria-label="오늘 목표 달성률" />
        </StatCard>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>오늘의 추천 질문</CardTitle>
            <CardDescription>
              {weaknesses[0] ? `최근 취약점 '${weaknesses[0].label}'을(를) 훈련하는 질문입니다.` : "아직 평가 기록이 없어 서베이 주제 기준으로 추천합니다."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {recommended ? (
              <>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="accent">{QUESTION_TYPE_META[recommended.type].label}</Badge>
                  <Badge variant="secondary">{topicLabel(recommended.topic)}</Badge>
                </div>
                <p className="leading-relaxed">{recommended.text}</p>
                <Button asChild>
                  <Link href={`/practice/session?q=${recommended.id}`}>이 질문 연습하기</Link>
                </Button>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">추천할 질문이 없습니다.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>취약점 요약</CardTitle>
            <CardDescription>최근 답변에 가중치를 둔 반복 횟수</CardDescription>
          </CardHeader>
          <CardContent>
            {weaknesses.length ? (
              <ul className="space-y-3">
                {weaknesses.map((w, i) => (
                  <li key={w.tag} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{i + 1}. {w.label}</span>
                      <span className="text-muted-foreground">{w.count}회</span>
                    </div>
                    <p className="text-muted-foreground text-xs">{WEAKNESS_META[w.tag].drill}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="아직 분석할 기록이 없어요" description="답변을 1개 이상 평가받으면 취약점이 표시됩니다." className="py-6" />
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>최근 학습 기록</CardTitle>
            <CardDescription>최근 평가 5건</CardDescription>
          </div>
          {recent.length > 0 && (
            <Button asChild variant="ghost" size="sm">
              <Link href="/feedback">전체 보기</Link>
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {recent.length ? (
            <FeedbackList items={recent} />
          ) : (
            <EmptyState title="아직 학습 기록이 없어요" description="Practice에서 첫 답변을 녹음해 보세요." action={<Button asChild size="sm"><Link href="/practice">연습 시작</Link></Button>} />
          )}
        </CardContent>
      </Card>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
