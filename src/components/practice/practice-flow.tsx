"use client";

import { useState, type ReactNode } from "react";
import { FileText, Loader2, Mic, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QuestionCard } from "@/components/practice/question-card";
import { PracticeSession } from "@/components/practice/practice-session";
import { ScriptView } from "@/components/learning/script-writer";
import { apiFetch, ClientApiError } from "@/features/recording/upload";
import { koreanRatio, scriptParagraphs, type ScriptResult } from "@/features/learning/script-schema";
import type { SavedScript } from "@/features/learning/records";
import type { Question } from "@/features/questions/data";
import { cn } from "@/lib/utils";

type Step = "write" | "script" | "record";
type Current = { draft: string; result: ScriptResult; saved: boolean };

const STEPS: { id: Step; label: string }[] = [
  { id: "write", label: "1. 답변 작문" },
  { id: "script", label: "2. 스크립트 익히기" },
  { id: "record", label: "3. 녹음·AI 평가" },
];

/**
 * 유형별 연습: 질문 → 영어+한국어로 답변 작문 → AI가 IH 영어 스크립트로 변환·저장
 * → 스크립트 익히기(듣기·따라 말하기) → 녹음하고 AI 평가.
 */
export function PracticeFlow({
  question,
  retryOf,
  aiAvailable,
  initialScript,
  templateHint,
}: {
  question: Question;
  retryOf: { id: string; total: number | null } | null;
  aiAvailable: boolean;
  initialScript?: SavedScript;
  templateHint?: ReactNode;
}) {
  const [current, setCurrent] = useState<Current | null>(initialScript ? { draft: initialScript.draft, result: initialScript.result, saved: true } : null);
  const [step, setStep] = useState<Step>(retryOf ? "record" : initialScript ? "script" : "write");
  const [draft, setDraft] = useState(initialScript?.draft ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = draft.trim();
  const ratio = koreanRatio(trimmed);

  async function convert() {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ id: string; result: ScriptResult; saved: boolean }>("/api/learning/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, draft: trimmed }),
      });
      setCurrent({ draft: trimmed, result: res.result, saved: res.saved });
      setStep("script");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "스크립트를 만들지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  function go(s: Step) {
    setStep(s);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="space-y-4">
      <nav aria-label="연습 단계" className="flex flex-wrap gap-1.5">
        {STEPS.map((s) => {
          const disabled = s.id === "script" && !current;
          return (
            <button
              key={s.id}
              type="button"
              disabled={disabled}
              onClick={() => go(s.id)}
              aria-current={step === s.id ? "step" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-sm transition-colors",
                step === s.id ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted",
                disabled && "cursor-not-allowed opacity-50 hover:bg-transparent",
              )}
            >
              {s.label}
            </button>
          );
        })}
      </nav>

      {step !== "record" && <QuestionCard question={question} />}

      {step === "write" && (
        <Card>
          <CardHeader>
            <CardTitle>영어로 답을 적어 보세요</CardTitle>
            <CardDescription>모르는 단어나 문장은 한국어로 적어도 괜찮아요. 내가 적은 내용 그대로 IH 수준 영어로 바꿔 줍니다. 적지 않은 경험은 만들지 않아요.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {templateHint}
            <div className="space-y-1.5">
              <Label htmlFor="draft">내 답변 (영어 + 한국어)</Label>
              <Textarea
                id="draft"
                rows={8}
                maxLength={1500}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="예) I usually go to 동네 공원 near my house. I go there 일주일에 세 번 with my mom. 거기서 산책하고 벤치에 앉아서 쉬어요."
              />
              <p className="text-muted-foreground flex justify-between text-xs">
                <span>{trimmed ? `한국어 비율 약 ${Math.round(ratio * 100)}%` : "짧아도 괜찮아요. 내 경험을 사실대로 적어 주세요."}</span>
                <span>{draft.length}/1500</span>
              </p>
            </div>
            {!aiAvailable && (
              <Alert variant="warning">
                <AlertDescription>AI 키가 설정되지 않아 IH 영어 변환을 쓸 수 없어요. 바로 녹음하기는 가능합니다.</AlertDescription>
              </Alert>
            )}
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-wrap gap-2">
              <Button onClick={convert} disabled={!aiAvailable || busy || trimmed.length < 10}>
                {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} {busy ? "바꾸는 중…" : "IH 영어로 바꾸기"}
              </Button>
              <Button variant="outline" onClick={() => go("record")}>
                <Mic /> 작문 없이 바로 녹음하기
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "script" && current && (
        <ScriptView draft={current.draft} result={current.result} saved={current.saved} onRecord={() => go("record")} onRewrite={() => go("write")} />
      )}

      {/* Kept mounted so a recording in progress survives switching steps. */}
      <div hidden={step !== "record"} className="space-y-4">
        {current && current.result.script.length > 0 ? (
          <details className="bg-card group rounded-lg border">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium">
              <FileText className="text-primary size-4" />
              내 스크립트 보기
              <span className="text-muted-foreground ml-auto text-xs group-open:hidden">펼치기</span>
              <span className="text-muted-foreground ml-auto hidden text-xs group-open:inline">접기</span>
            </summary>
            <div className="space-y-3 border-t px-4 py-3">
              {current.result.outline.length > 0 && (
                <p className="text-muted-foreground text-xs">순서: {current.result.outline.map((o) => o.label).join(" → ")}</p>
              )}
              {scriptParagraphs(current.result).map((p, i) => (
                <div key={i}>
                  <p className="text-sm leading-relaxed" lang="en">
                    {p.sentences.map((s) => s.en).join(" ")}
                  </p>
                  <p className="text-muted-foreground text-xs">{p.sentences.map((s) => s.ko).join(" ")}</p>
                </div>
              ))}
            </div>
          </details>
        ) : (
          step === "record" && (
            <p className="text-muted-foreground text-sm">
              스크립트 없이 녹음해요.{" "}
              <button type="button" className="text-primary hover:underline" onClick={() => go("write")}>
                먼저 답변 작문하기
              </button>
            </p>
          )
        )}
        <PracticeSession question={question} retryOf={retryOf} aiAvailable={aiAvailable} />
      </div>
    </div>
  );
}
