"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { saveReviewSentence } from "@/features/learning/client";
import type { ReviewSentence } from "@/features/learning/progress";
import { ListenButtons } from "./sentence-card";

/** Sentences the learner marked "다시 볼 문장". */
export function ReviewList({ items }: { items: ReviewSentence[] }) {
  const [list, setList] = useState(items);
  if (list.length === 0) {
    return <p className="text-muted-foreground text-sm">아직 저장한 문장이 없어요. 학습 중 &quot;다시 볼 문장&quot; 버튼을 누르면 여기에 모입니다.</p>;
  }
  return (
    <ul className="space-y-2">
      {list.map((s) => (
        <li key={s.itemId} className="rounded-lg border p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium" lang="en">
                {s.en}
              </p>
              <p className="text-muted-foreground text-sm">{s.ko}</p>
              {s.source && <p className="text-muted-foreground mt-1 text-xs">{s.source}</p>}
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="다시 볼 문장에서 빼기"
              onClick={async () => {
                try {
                  await saveReviewSentence(s.en, s.ko, s.source, false);
                  setList((l) => l.filter((x) => x.itemId !== s.itemId));
                } catch {
                  toast.error("변경하지 못했습니다.");
                }
              }}
            >
              <X />
            </Button>
          </div>
          <div className="mt-2">
            <ListenButtons text={s.en} />
          </div>
        </li>
      ))}
    </ul>
  );
}
