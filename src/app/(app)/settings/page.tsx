import { Suspense } from "react";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getUserAndProfile } from "@/features/data/records";
import { isAIConfigured, serverEnv } from "@/lib/server/env";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { SettingsForm } from "@/components/settings/settings-form";
import { DataManagement } from "@/components/settings/data-management";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Settings" };

async function SettingsContent({ searchParams }: { searchParams: PageProps<"/settings">["searchParams"] }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { profile } = await getUserAndProfile(supabase);
  const [a, e, m] = await Promise.all([
    supabase.from("answers").select("id", { count: "exact", head: true }),
    supabase.from("evaluations").select("id", { count: "exact", head: true }),
    supabase.from("mock_tests").select("id", { count: "exact", head: true }),
  ]);
  const ai = isAIConfigured();

  return (
    <>
      <PageHeader title="설정" />
      {sp.welcome && (
        <Alert variant="info" className="mb-4">
          <AlertTitle>환영합니다</AlertTitle>
          <AlertDescription>시험 예정일과 서베이 주제를 먼저 설정하면 추천 질문과 모의고사가 맞춰집니다.</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4">
        <SettingsForm
          profile={{
            target_grade: profile?.target_grade ?? "IH",
            exam_date: profile?.exam_date ?? null,
            daily_goal_minutes: profile?.daily_goal_minutes ?? 20,
            self_assessment_level: profile?.self_assessment_level ?? 4,
            survey_topics: profile?.survey_topics ?? [],
          }}
        />
        <DataManagement counts={{ answers: a.count ?? 0, evaluations: e.count ?? 0, mockTests: m.count ?? 0 }} />
        <Card>
          <CardHeader>
            <CardTitle>AI 연결 상태</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="flex items-center gap-2">Gemini API {ai ? <Badge variant="success">설정됨</Badge> : <Badge variant="warning">미설정</Badge>}</p>
            {ai && <p className="text-muted-foreground">평가 모델 {serverEnv.evalModel}</p>}
            <p className="text-muted-foreground">음성 인식: 브라우저 내장 기능 (Chrome, Edge 권장)</p>
            <p className="text-muted-foreground text-xs">API 키는 서버 환경변수에만 저장되며 브라우저로 전송되지 않습니다.</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsContent searchParams={searchParams} />
    </Suspense>
  );
}
