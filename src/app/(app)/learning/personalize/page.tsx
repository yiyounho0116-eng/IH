import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TEMPLATES } from "@/features/learning/catalog";
import { loadGenerations } from "@/features/learning/records";
import { isAIConfigured } from "@/lib/server/env";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { Personalizer } from "@/components/learning/personalizer";

async function PersonalizeContent() {
  const supabase = await createClient();
  const recent = await loadGenerations(supabase, 5);
  return <Personalizer templates={TEMPLATES.map((t) => ({ id: t.id, title: t.title }))} aiAvailable={isAIConfigured()} recent={recent} />;
}

export default function PersonalizePage() {
  return (
    <>
      <Link href="/learning" className="text-muted-foreground mb-3 inline-flex items-center gap-1 text-sm hover:underline">
        <ChevronLeft className="size-4" /> 사전 학습
      </Link>
      <PageHeader title="내 경험으로 문장 만들기" description="한국어로 적은 내 경험을 OPIc 답변용 영어 문장으로 바꿉니다. 입력하지 않은 내용은 만들지 않고 [ ] 빈칸으로 남깁니다." />
      <Suspense fallback={<PageSkeleton />}>
        <PersonalizeContent />
      </Suspense>
    </>
  );
}
