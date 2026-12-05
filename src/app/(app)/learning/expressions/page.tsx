import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { EXPRESSION_CATEGORIES } from "@/features/learning/catalog";
import { loadLearningItems } from "@/features/learning/records";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { ExpressionBank } from "@/components/learning/expression-bank";

async function ExpressionsContent({ searchParams }: { searchParams: PageProps<"/learning/expressions">["searchParams"] }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const items = await loadLearningItems(supabase);
  const flags = Object.fromEntries(items.filter((i) => i.kind === "expression").map((i) => [i.itemId, { memorized: i.memorized, needsReview: i.needsReview }]));
  return <ExpressionBank categories={EXPRESSION_CATEGORIES} initialFlags={flags} reviewOnly={sp.review === "1"} />;
}

export default function ExpressionsPage({ searchParams }: PageProps<"/learning/expressions">) {
  return (
    <>
      <Link href="/learning" className="text-muted-foreground mb-3 inline-flex items-center gap-1 text-sm hover:underline">
        <ChevronLeft className="size-4" /> 사전 학습
      </Link>
      <PageHeader title="Expression Bank" description="표현마다 뜻, 쓰는 상황, 예문을 보고 듣고 따라 말해 보세요. 외운 표현은 체크해 두면 진도에 반영됩니다." />
      <Suspense fallback={<PageSkeleton />}>
        <ExpressionsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
