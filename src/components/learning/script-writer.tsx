"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ScriptResult } from "@/features/learning/script-schema";
import { ListenButtons, SaveSentenceButton } from "./sentence-card";
import { SpeakCheck } from "./speak-check";

export function ScriptView({ draft, result, saved, onRecord, onRewrite }: { draft: string; result: ScriptResult; saved: boolean; onRecord?: () => void; onRewrite?: () => void }) {
  const [practice, setPractice] = useState<number | null>(null);
  if (result.script.length === 0) {
    return (
      <Alert variant="warning">
        <AlertTitle>스크립트를 만들지 못했어요</AlertTitle>
        <AlertDescription className="space-y-2">
          <p>{result.missing_info.join(" ") || "질문에 맞는 답변을 조금 더 적어 주세요."}</p>
          {onRewrite && (
            <Button size="sm" variant="outline" onClick={onRewrite}>
              다시 작문하기
            </Button>
          )}
        </AlertDescription>
      </Alert>
    );
  }
  const full = result.script.map((s) => s.en).join(" ");
  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>IH 스크립트</CardTitle>
            {saved && <Badge variant="success">내 스크립트에 저장됨</Badge>}
          </div>
          <CardDescription className="line-clamp-2">내가 쓴 답변: {draft}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {result.kept_facts.length > 0 && (
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="text-muted-foreground">그대로 살린 내 이야기:</span>
              {result.kept_facts.map((f) => (
                <Badge key={f} variant="secondary">
                  {f}
                </Badge>
              ))}
            </div>
          )}
          {result.missing_info.length > 0 && (
            <Alert variant="info">
              <AlertDescription>[ ] 칸은 내가 적지 않은 정보예요. 직접 채워서 말하세요: {result.missing_info.join(", ")}</AlertDescription>
            </Alert>
          )}
          <ol className="space-y-2">
            {result.script.map((s, i) => (
              <li key={i} className="rounded-lg border p-3">
                <p className="font-medium" lang="en">
                  {s.en}
                </p>
                <p className="text-muted-foreground text-sm">{s.ko}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  <ListenButtons text={s.en} />
                  <Button size="sm" variant="ghost" onClick={() => setPractice(practice === i ? null : i)} aria-expanded={practice === i}>
                    따라 말하기
                  </Button>
                </div>
                {practice === i && (
                  <div className="mt-2">
                    <SpeakCheck sentence={s} mode="read" source="내 스크립트" />
                  </div>
                )}
              </li>
            ))}
          </ol>
          <div className="bg-muted rounded-lg p-4">
            <p className="mb-1 text-sm font-semibold">전체 스크립트</p>
            <p className="text-sm leading-relaxed" lang="en">
              {full}
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              <ListenButtons text={full} />
              <SaveSentenceButton sentence={{ en: full, ko: result.script.map((s) => s.ko).join(" ") }} source="내 스크립트 · 전체" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {onRecord && (
              <Button onClick={onRecord}>
                스크립트 익혔어요, 녹음하러 가기 <ArrowRight />
              </Button>
            )}
            {onRewrite && (
              <Button variant="outline" onClick={onRewrite}>
                다시 작문하기
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {result.korean_parts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>한국어로 쓴 부분은 이렇게 말해요</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {result.korean_parts.map((k, i) => (
                <li key={i} className="grid gap-1 py-2 text-sm sm:grid-cols-2">
                  <span>{k.korean}</span>
                  <span className="font-medium" lang="en">
                    {k.english}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {result.corrections.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>내 영어를 이렇게 고쳤어요</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {result.corrections.map((c, i) => (
              <div key={i} className="rounded-lg border p-3 text-sm">
                <p className="text-muted-foreground line-through" lang="en">
                  {c.original}
                </p>
                <p className="font-medium" lang="en">
                  {c.improved}
                </p>
                <p className="text-muted-foreground mt-1">{c.reason}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {(result.key_expressions.length > 0 || result.tips.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>외워 둘 표현과 다음 팁</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="grid gap-2 sm:grid-cols-2">
              {result.key_expressions.map((k) => (
                <li key={k.en} className="rounded-lg border p-3">
                  <span className="font-medium" lang="en">
                    {k.en}
                  </span>
                  <span className="text-muted-foreground block text-sm">{k.ko}</span>
                </li>
              ))}
            </ul>
            {result.tips.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {result.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}
