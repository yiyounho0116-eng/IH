import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getUserAndProfile } from "@/features/data/records";
import { isOpenAIConfigured } from "@/lib/server/env";
import type { MockReport } from "@/features/mock-test/report";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { MockSetup } from "@/components/mock-test/mock-setup";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Mock Test" };

const STATUS = { in_progress: "진행 중", submitted: "제출됨", evaluating: "평가 중", completed: "완료", failed: "평가 실패" } as Record<string, string>;

async function MockContent() {
  const supabase = await createClient();
  const { profile } = await getUserAndProfile(supabase);
  const { data: tests } = await supabase.from("mock_tests").select("id, status, difficulty, started_at, report").order("started_at", { ascending: false }).limit(20);

  return (
    <>
      <PageHeader title="실전 모의고사" description="실제 OPIc 진행 방식을 참고한 연습 환경입니다. 공식 시험과 같지 않으며 공식 등급을 제공하지 않습니다." />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MockSetup defaultTopics={profile?.survey_topics ?? []} defaultDifficulty={profile?.self_assessment_level ?? 4} sttAvailable={isOpenAIConfigured()} />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>응시 기록</CardTitle>
            <CardDescription>최근 20회</CardDescription>
          </CardHeader>
          <CardContent>
            {tests?.length ? (
              <ul className="divide-y">
                {tests.map((t) => {
                  const report = t.report as unknown as MockReport | null;
                  const href = t.status === "in_progress" ? `/mock-test/${t.id}` : `/mock-test/${t.id}/report`;
                  return (
                    <li key={t.id}>
                      <Link href={href} className="hover:bg-muted flex items-center gap-2 px-1 py-2.5 text-sm">
                        <span className="min-w-0 flex-1">
                          <span className="block">{formatDateTime(t.started_at)}</span>
                          <span className="text-muted-foreground text-xs">난이도 {t.difficulty}단계</span>
                        </span>
                        {report?.average_score != null && <span className="font-semibold tabular-nums">{report.average_score}점</span>}
                        <Badge variant={t.status === "completed" ? "secondary" : t.status === "in_progress" ? "accent" : "warning"}>{STATUS[t.status] ?? t.status}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">아직 응시 기록이 없습니다.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export default function MockTestPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MockContent />
    </Suspense>
  );
}
