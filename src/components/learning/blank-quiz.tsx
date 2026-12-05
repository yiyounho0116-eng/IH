"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isBlankCorrect } from "@/features/learning/match";
import type { Blank } from "@/features/learning/types";
import { cn } from "@/lib/utils";

/** Fill-in-the-blank items checked on the device (no AI needed). */
export function BlankQuiz({ items, onAllCorrect }: { items: Blank[]; onAllCorrect?: () => void }) {
  const [values, setValues] = useState<string[]>(() => items.map(() => ""));
  const [checked, setChecked] = useState(false);
  const [shown, setShown] = useState<boolean[]>(() => items.map(() => false));
  const correct = items.map((b, i) => isBlankCorrect(values[i], b.answer, b.accept));
  const score = correct.filter(Boolean).length;

  return (
    <div className="space-y-3">
      {items.map((b, i) => {
        const [before, after] = b.sentence.split("___");
        const state = checked ? (correct[i] ? "ok" : "wrong") : null;
        return (
          <div key={i} className="rounded-lg border p-4">
            <p className="flex flex-wrap items-center gap-1.5 text-lg" lang="en">
              <span>{before}</span>
              <Input
                aria-label={`${i + 1}번 빈칸`}
                value={values[i]}
                onChange={(e) => {
                  const next = [...values];
                  next[i] = e.target.value;
                  setValues(next);
                  setChecked(false);
                }}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                className={cn("h-9 w-36 text-base", state === "ok" && "border-success", state === "wrong" && "border-destructive")}
              />
              <span>{after}</span>
              {state === "ok" && <Check className="text-success size-5" aria-label="정답" />}
              {state === "wrong" && <X className="text-destructive size-5" aria-label="오답" />}
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              {b.ko} · 힌트: {b.hint}
            </p>
            {checked && !correct[i] && (
              <div className="mt-1 text-sm">
                {shown[i] ? (
                  <span>
                    정답: <b lang="en">{b.answer}</b>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="text-primary hover:underline"
                    onClick={() => {
                      const next = [...shown];
                      next[i] = true;
                      setShown(next);
                    }}
                  >
                    정답 보기
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div className="flex items-center gap-3">
        <Button
          onClick={() => {
            setChecked(true);
            if (correct.every(Boolean)) onAllCorrect?.();
          }}
        >
          채점하기
        </Button>
        {checked && (
          <span className="text-sm">
            {items.length}문제 중 {score}개 정답{score === items.length ? " · 모두 맞혔어요" : ""}
          </span>
        )}
      </div>
    </div>
  );
}
