import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isPracticeType, QUESTION_TYPE_META, questionsByType, topicLabel } from "@/features/questions/data";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { templatesForType } from "@/features/learning/catalog";

async function TypeContent({ params }: { params: PageProps<"/practice/[type]">["params"] }) {
  const { type } = await params;
  if (!isPracticeType(type)) notFound();
  const meta = QUESTION_TYPE_META[type];
  const questions = questionsByType(type);

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("answers")
    .select("question_id, evaluations(total_score)")
    .in("question_id", questions.map((q) => q.id))
    .order("created_at", { ascending: false });
  const stats = new Map<string, { count: number; last: number | null }>();
  for (const r of rows ?? []) {
    const s = stats.get(r.question_id) ?? { count: 0, last: null };
    const evaluation = r.evaluations as unknown as { total_score: number } | null;
    s.count += 1;
    if (s.last === null && evaluation) s.last = evaluation.total_score;
    stats.set(r.question_id, s);
  }

  return (
    <>
      <Link href="/practice" className="text-muted-foreground mb-3 inline-flex items-center gap-1 text-sm hover:underline">
        <ChevronLeft className="size-4" /> 유형 목록
      </Link>
      <PageHeader
        title={meta.label}
        description={`${meta.ko} · ${meta.tip}`}
        actions={templatesForType(type).map((t) => (
          <Button key={t.id} asChild variant="outline" size="sm">
            <Link href={`/learning/${t.id}`}>템플릿 배우기: {t.title}</Link>
          </Button>
        ))}
      />
      <div className="grid gap-3">
        {questions.map((q) => {
          const s = stats.get(q.id);
          return (
            <Card key={q.id} className="py-4">
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary">{topicLabel(q.topic)}</Badge>
                    {s ? <Badge variant="outline">답변 {s.count}회{s.last !== null ? ` · 최근 ${s.last}점` : ""}</Badge> : <Badge variant="accent">새 질문</Badge>}
                  </div>
                  <p className="text-sm leading-relaxed">{q.text}</p>
                </div>
                <Button asChild className="shrink-0">
                  <Link href={`/practice/session?q=${q.id}`}>연습하기</Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}

export default function PracticeTypePage({ params }: PageProps<"/practice/[type]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TypeContent params={params} />
    </Suspense>
  );
}
