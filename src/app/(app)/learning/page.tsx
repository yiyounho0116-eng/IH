import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, BookOpen, CheckCircle2, LayoutTemplate, MessageSquareQuote, PenLine } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { BASIC_UNITS, TEMPLATES } from "@/features/learning/catalog";
import { learningSummary, type LearningItem } from "@/features/learning/progress";
import { loadLearningItems } from "@/features/learning/records";
import { LESSON_STEPS, type Lesson } from "@/features/learning/types";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { StatCard } from "@/components/home/stat-card";
import { ReviewList } from "@/components/learning/review-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Learning" };

function LessonList({ lessons, items }: { lessons: Lesson[]; items: LearningItem[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {lessons.map((l, i) => {
        const rec = items.find((x) => x.kind === l.kind && x.itemId === l.id);
        return (
          <Link key={l.id} href={`/learning/${l.id}`} className="hover:bg-muted/60 rounded-lg border p-4 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">
                {l.kind === "unit" ? `${i + 1}. ` : ""}
                {l.title}
              </p>
              {rec?.completed ? (
                <Badge variant="success">
                  <CheckCircle2 className="size-3" /> 완료
                </Badge>
              ) : rec && rec.lastStep > 0 ? (
                <Badge variant="accent">
                  {rec.lastStep}/{LESSON_STEPS.length}단계
                </Badge>
              ) : null}
            </div>
            <p className="text-muted-foreground mt-1 text-sm">{l.summary}</p>
          </Link>
        );
      })}
    </div>
  );
}

async function LearningContent() {
  const supabase = await createClient();
  const items = await loadLearningItems(supabase);
  const s = learningSummary(items);

  return (
    <>
      <PageHeader
        title="사전 학습"
        description="기초 문장 → 유형별 템플릿 → 표현 → 내 이야기 → 말하기 연습 순서로 준비합니다. 진도는 내가 학습한 기록으로만 계산합니다."
        actions={
          <Button asChild>
            <Link href={s.inProgress[0] ? `/learning/${s.inProgress[0].lesson.id}` : `/learning/${BASIC_UNITS[0].id}`}>
              {s.inProgress[0] ? "이어서 학습" : "첫 단원 시작"} <ArrowRight />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Basic English" value={`${s.basics.done} / ${s.basics.total}단원`}>
          <Progress value={s.basics.percent} aria-label="Basic English 진행률" />
        </StatCard>
        <StatCard title="OPIc Templates" value={`${s.templates.done} / ${s.templates.total}유형`}>
          <Progress value={s.templates.percent} aria-label="템플릿 진행률" />
        </StatCard>
        <StatCard title="외운 표현" value={`${s.expressions.done} / ${s.expressions.total}개`}>
          <Progress value={s.expressions.percent} aria-label="표현 암기 진행률" />
        </StatCard>
      </div>

      {s.inProgress.length > 0 && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>이어서 학습하기</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {s.inProgress.slice(0, 3).map(({ lesson, step }) => (
              <Button key={lesson.id} asChild variant="outline" size="sm">
                <Link href={`/learning/${lesson.id}`}>
                  {lesson.title} · {step}/{LESSON_STEPS.length}단계
                </Link>
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="text-primary size-5" /> A. Basic English
              </CardTitle>
              <CardDescription>OPIc 답변에 꼭 필요한 문법만 쉬운 설명과 예문으로 배웁니다.</CardDescription>
            </CardHeader>
            <CardContent>
              <LessonList lessons={BASIC_UNITS} items={items} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LayoutTemplate className="text-primary size-5" /> B. OPIc Templates
              </CardTitle>
              <CardDescription>질문 유형별 답변 순서와 바로 쓰는 템플릿. 초보자 답변과 IH 확장 답변을 비교합니다.</CardDescription>
            </CardHeader>
            <CardContent>
              <LessonList lessons={TEMPLATES} items={items} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquareQuote className="text-primary size-5" /> C. Expression Bank
              </CardTitle>
              <CardDescription>답변 시작, 이유, 감정, 마무리, 말이 막혔을 때 쓰는 표현 40개</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full">
                <Link href="/learning/expressions">표현 익히기</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PenLine className="text-primary size-5" /> 내 경험으로 문장 만들기
              </CardTitle>
              <CardDescription>한국어로 내 경험을 적으면 AI가 내가 말할 영어 문장으로 바꿔 줍니다.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full">
                <Link href="/learning/personalize">문장 만들기</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>유형별 학습 진행률</CardTitle>
              <CardDescription>완료한 단원 기준</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {s.byType.map((t) => (
                <div key={t.type}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>
                      {t.label} <span className="text-muted-foreground">{t.ko}</span>
                    </span>
                    <span className="text-muted-foreground">
                      {t.completed}/{t.total}
                    </span>
                  </div>
                  <Progress value={t.percent} aria-label={`${t.label} 진행률`} />
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>다시 볼 문장</CardTitle>
              <CardDescription>{s.reviewSentences.length}개 · 반복 학습이 필요한 문장</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ReviewList items={s.reviewSentences.slice(0, 20)} />
              {s.reviewExpressions.length > 0 && (
                <p className="text-sm">
                  다시 볼 표현 {s.reviewExpressions.length}개는{" "}
                  <Link href="/learning/expressions?review=1" className="text-primary hover:underline">
                    Expression Bank
                  </Link>
                  에서 볼 수 있어요.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function LearningPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LearningContent />
    </Suspense>
  );
}
