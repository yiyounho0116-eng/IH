import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { QUESTION_TYPES, QUESTION_TYPE_META, questionsByType } from "@/features/questions/data";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Practice" };

export default function PracticePage() {
  return (
    <>
      <PageHeader title="유형별 연습" description="유형을 고르고 질문에 영어로 답하세요. 녹음 → 음성 인식 → AI 평가 순서로 진행됩니다." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {QUESTION_TYPES.map((type) => {
          const meta = QUESTION_TYPE_META[type];
          const count = questionsByType(type).length;
          return (
            <Card key={type} className="justify-between">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{meta.label}</CardTitle>
                  <Badge variant="secondary">{count}문항</Badge>
                </div>
                <CardDescription>{meta.ko} · {meta.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="bg-muted rounded-md px-3 py-2 text-sm">{meta.tip}</p>
              </CardContent>
              <CardFooter>
                <Link href={`/practice/${type}`} className="text-primary inline-flex items-center gap-1 text-sm font-medium hover:underline">
                  질문 보기 <ArrowRight className="size-4" />
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>
      <p className="text-muted-foreground mt-6 text-xs">모든 질문은 OPIc 유형을 참고해 만든 연습용 자체 문항이며 공식 기출 문항이 아닙니다.</p>
    </>
  );
}
