"use client";

import { useState } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatSeconds, scriptParagraphs, speakingSeconds, type ScriptResult } from "@/features/learning/script-schema";
import { ListenButtons, SaveSentenceButton } from "./sentence-card";
import { SpeakCheck } from "./speak-check";

/** The IH script made from the learner's written answer: answer, fixes, key expressions, memorising order. */
export function ScriptView({ draft, result, saved, onRecord, onRewrite }: { draft: string; result: ScriptResult; saved: boolean; onRecord?: () => void; onRewrite?: () => void }) {
  const [practice, setPractice] = useState<number | null>(null);
  const [showKo, setShowKo] = useState(true);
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
  const time = speakingSeconds(full);
  const paragraphs = scriptParagraphs(result);
  const fixes = [
    ...result.corrections.map((c) => ({ original: c.original, improved: c.improved, reason: c.reason })),
    ...result.korean_parts.map((k) => ({ original: k.korean, improved: k.english, reason: "한국어로 쓴 부분" })),
  ];

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>1. 영어 답변 (IH 목표)</CardTitle>
            {saved && <Badge variant="success">내 스크립트에 저장됨</Badge>}
          </div>
          <CardDescription className="flex items-center gap-1.5">
            <Clock className="size-4" /> 예상 답변 시간: 약 {time.min === time.max ? formatSeconds(time.min) : `${formatSeconds(time.min)}~${formatSeconds(time.max)}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {result.missing_info.length > 0 && (
            <Alert variant="info">
              <AlertDescription>[ ] 칸은 내가 적지 않은 정보예요. 직접 채워서 말하세요: {result.missing_info.join(", ")}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap gap-1">
            <ListenButtons text={full} />
            <Button size="sm" variant="ghost" onClick={() => setShowKo((v) => !v)} aria-pressed={showKo}>
              {showKo ? "한국어 해석 숨기기" : "한국어 해석 보기"}
            </Button>
            <SaveSentenceButton sentence={{ en: full, ko: result.script.map((s) => s.ko).join(" ") }} source="내 스크립트 · 전체" />
          </div>
          {paragraphs.map((p, pi) => (
            <section key={pi} className="space-y-1">
              {p.label && <p className="text-muted-foreground text-xs font-medium">{p.label}</p>}
              <div className="space-y-1">
                {p.sentences.map((s) => (
                  <div key={s.index} className="hover:bg-muted/60 rounded-md px-2 py-1">
                    <div className="flex items-start gap-2">
                      <p className="flex-1 leading-relaxed" lang="en">
                        {s.en}
                      </p>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 shrink-0 px-2 text-xs"
                        onClick={() => setPractice(practice === s.index ? null : s.index)}
                        aria-expanded={practice === s.index}
                      >
                        따라 말하기
                      </Button>
                    </div>
                    {showKo && <p className="text-muted-foreground text-sm">{s.ko}</p>}
                    {practice === s.index && (
                      <div className="mt-2">
                        <SpeakCheck sentence={s} mode="read" source="내 스크립트" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
          <p className="text-muted-foreground border-t pt-3 text-xs">내가 쓴 답변: {draft}</p>
        </CardContent>
      </Card>

      {fixes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>2. 핵심 수정 포인트</CardTitle>
            <CardDescription>내가 쓴 표현을 이렇게 바꿨어요.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="text-muted-foreground border-b text-left text-xs">
                    <th className="py-2 pr-3 font-medium">내가 쓴 표현</th>
                    <th className="py-2 pr-3 font-medium">자연스러운 표현</th>
                    <th className="py-2 font-medium">이유</th>
                  </tr>
                </thead>
                <tbody>
                  {fixes.map((f, i) => (
                    <tr key={i} className="border-b last:border-0 align-top">
                      <td className="text-muted-foreground py-2 pr-3">{f.original}</td>
                      <td className="py-2 pr-3 font-medium" lang="en">
                        {f.improved}
                      </td>
                      <td className="text-muted-foreground py-2">{f.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {result.key_expressions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>3. 꼭 익혀둘 표현</CardTitle>
            <CardDescription>다른 주제에도 그대로 쓸 수 있어요.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 sm:grid-cols-2">
              {result.key_expressions.map((k) => (
                <li key={k.en} className="flex items-start justify-between gap-2 rounded-lg border p-3">
                  <span>
                    <span className="font-medium" lang="en">
                      {k.en}
                    </span>
                    <span className="text-muted-foreground block text-sm">{k.ko}</span>
                  </span>
                  <SaveSentenceButton sentence={{ en: k.en, ko: k.ko }} source="내 스크립트 · 표현" />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>4. 연습 팁</CardTitle>
          <CardDescription>문장을 통째로 외우기보다 아래 순서로 기억해서 말해 보세요.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {result.outline.length > 0 && (
            <ol className="space-y-1.5">
              {result.outline.map((o, i) => (
                <li key={i} className="flex gap-2 text-sm">
                  <span className="text-primary w-5 shrink-0 font-semibold">{i + 1}.</span>
                  <span>
                    <span className="font-medium" lang="en">
                      {o.label}
                    </span>
                    : {o.ko}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {result.tips.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {result.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          <p className="bg-muted rounded-md p-3 text-sm">IH에서는 어려운 단어를 많이 쓰는 것보다, 익숙한 단어로 내 경험을 구체적으로 설명하고 문장을 자연스럽게 잇는 것이 더 중요해요.</p>
          <div className="flex flex-wrap gap-2 pt-1">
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
    </>
  );
}
