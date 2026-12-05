import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getLesson } from "@/features/learning/catalog";
import { loadLearningItems } from "@/features/learning/records";
import { getQuestion, type Question } from "@/features/questions/data";
import { isAIConfigured } from "@/lib/server/env";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { EmptyState } from "@/components/layout/empty-state";
import { LessonPlayer } from "@/components/learning/lesson-player";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

async function LessonContent({ params }: { params: PageProps<"/learning/[lessonId]">["params"] }) {
  const { lessonId } = await params;
  const lesson = getLesson(lessonId);
  if (!lesson) {
    return <EmptyState title="학습 단원을 찾을 수 없어요" action={<Button asChild size="sm"><Link href="/learning">사전 학습으로</Link></Button>} />;
  }
  const supabase = await createClient();
  const items = await loadLearningItems(supabase);
  const rec = items.find((i) => i.kind === lesson.kind && i.itemId === lesson.id);
  const questions = lesson.task.questionIds.map(getQuestion).filter((q): q is Question => Boolean(q));
  // Resume at the saved step; a finished lesson starts over from the concept.
  const initialStep = rec && !rec.completed && rec.lastStep > 0 ? rec.lastStep - 1 : 0;

  return (
    <>
      <Link href="/learning" className="text-muted-foreground mb-3 inline-flex items-center gap-1 text-sm hover:underline">
        <ChevronLeft className="size-4" /> 사전 학습
      </Link>
      <PageHeader
        title={lesson.title}
        description={lesson.summary}
        actions={<Badge variant="secondary">{lesson.kind === "unit" ? "Basic English" : "OPIc Template"}</Badge>}
      />
      <LessonPlayer key={lesson.id} lesson={lesson} questions={questions} initialStep={initialStep} initiallyCompleted={rec?.completed ?? false} aiAvailable={isAIConfigured()} />
    </>
  );
}

export default function LessonPage({ params }: PageProps<"/learning/[lessonId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LessonContent params={params} />
    </Suspense>
  );
}
