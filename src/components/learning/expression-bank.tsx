"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck, CheckCircle2, Circle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { saveProgress } from "@/features/learning/client";
import type { Expression, ExpressionCategory } from "@/features/learning/types";
import { cn } from "@/lib/utils";
import { ListenButtons } from "./sentence-card";
import { SpeakCheck } from "./speak-check";

type Flags = Record<string, { memorized: boolean; needsReview: boolean }>;

export function ExpressionBank({ categories, initialFlags, reviewOnly: initialReviewOnly }: { categories: ExpressionCategory[]; initialFlags: Flags; reviewOnly: boolean }) {
  const [active, setActive] = useState(categories[0].id);
  const [flags, setFlags] = useState<Flags>(initialFlags);
  const [reviewOnly, setReviewOnly] = useState(initialReviewOnly);
  const [practicing, setPracticing] = useState<string | null>(null);

  const toggle = async (e: Expression, key: "memorized" | "needsReview") => {
    const prev = flags[e.id] ?? { memorized: false, needsReview: false };
    const next = { ...prev, [key]: !prev[key] };
    setFlags((f) => ({ ...f, [e.id]: next }));
    try {
      await saveProgress({ kind: "expression", itemId: e.id, [key]: next[key] });
    } catch {
      setFlags((f) => ({ ...f, [e.id]: prev }));
      toast.error("저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }
  };

  const category = categories.find((c) => c.id === active)!;
  const shown = reviewOnly ? categories.flatMap((c) => c.items).filter((e) => flags[e.id]?.needsReview) : category.items;
  const memorizedIn = (c: ExpressionCategory) => c.items.filter((e) => flags[e.id]?.memorized).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="표현 분류">
        {categories.map((c) => (
          <Button
            key={c.id}
            role="tab"
            aria-selected={!reviewOnly && c.id === active}
            size="sm"
            variant={!reviewOnly && c.id === active ? "default" : "outline"}
            onClick={() => {
              setActive(c.id);
              setReviewOnly(false);
            }}
          >
            {c.title}
            <span className="opacity-70">
              {memorizedIn(c)}/{c.items.length}
            </span>
          </Button>
        ))}
        <Button role="tab" aria-selected={reviewOnly} size="sm" variant={reviewOnly ? "default" : "ghost"} onClick={() => setReviewOnly(true)}>
          <BookmarkCheck /> 다시 볼 표현
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{reviewOnly ? "다시 볼 표현" : category.title}</CardTitle>
          <CardDescription>{reviewOnly ? "반복 학습이 필요하다고 표시한 표현입니다." : category.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {shown.length === 0 && <p className="text-muted-foreground text-sm">아직 표시한 표현이 없어요.</p>}
          {shown.map((e) => {
            const f = flags[e.id] ?? { memorized: false, needsReview: false };
            return (
              <div key={e.id} className={cn("rounded-lg border p-4", f.memorized && "border-success/40")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold" lang="en">
                      {e.en}
                    </p>
                    <p className="text-sm">{e.ko}</p>
                  </div>
                  {f.memorized && <Badge variant="success">외움</Badge>}
                </div>
                <p className="text-muted-foreground mt-2 text-sm">
                  <span className="font-medium">언제 쓰나요?</span> {e.when}
                </p>
                <div className="bg-muted mt-2 rounded-md p-3">
                  <p lang="en">{e.example.en}</p>
                  <p className="text-muted-foreground text-sm">{e.example.ko}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  <ListenButtons text={e.example.en} />
                  <Button size="sm" variant="outline" onClick={() => setPracticing(practicing === e.id ? null : e.id)} aria-expanded={practicing === e.id}>
                    발음 연습
                  </Button>
                  <Button size="sm" variant={f.memorized ? "secondary" : "ghost"} onClick={() => toggle(e, "memorized")} aria-pressed={f.memorized}>
                    {f.memorized ? <CheckCircle2 className="text-success" /> : <Circle />} 외웠어요
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => toggle(e, "needsReview")} aria-pressed={f.needsReview}>
                    {f.needsReview ? <BookmarkCheck className="text-primary" /> : <Bookmark />} 다시 보기
                  </Button>
                </div>
                {practicing === e.id && (
                  <div className="mt-3">
                    <SpeakCheck sentence={e.example} mode="read" source={`표현 · ${e.en}`} />
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
