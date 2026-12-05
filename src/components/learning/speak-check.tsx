"use client";

import { useState } from "react";
import { Eye, Loader2, Mic, RotateCcw, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useListen } from "@/hooks/use-listen";
import { matchWords } from "@/features/learning/match";
import { STT_ISSUE_MESSAGES } from "@/features/recording/speech-recognition";
import type { Sentence } from "@/features/learning/types";
import { cn } from "@/lib/utils";
import { ListenButtons, SaveSentenceButton } from "./sentence-card";

/**
 * Say a sentence and see which words the browser recognised.
 * mode "read": the English is shown (따라 읽기). mode "recall": only Korean is shown until revealed.
 */
export function SpeakCheck({ sentence, mode, source }: { sentence: Sentence; mode: "read" | "recall"; source: string }) {
  const listen = useListen();
  const [revealed, setRevealed] = useState(mode === "read");
  const result = listen.status === "done" && listen.heard ? matchWords(sentence.en, listen.heard) : null;
  const showEnglish = revealed || listen.status === "done";

  return (
    <div className="rounded-lg border p-4">
      {mode === "recall" && <p className="mb-2 text-lg font-medium">{sentence.ko}</p>}
      {showEnglish ? (
        result ? (
          <p className="text-lg leading-relaxed" lang="en" aria-label="인식 결과와 비교한 문장">
            {result.words.map((w, i) => (
              <span key={i} className={cn("mr-1 inline-block", w.heard ? "text-foreground" : "text-destructive underline decoration-dotted")}>
                {w.word}
              </span>
            ))}
          </p>
        ) : (
          <p className={cn("leading-relaxed", mode === "read" ? "text-lg font-medium" : "text-base")} lang="en">
            {sentence.en}
          </p>
        )
      ) : (
        <p className="text-muted-foreground text-sm">영어로 먼저 말해 보고, 정답을 확인하세요.</p>
      )}
      {mode === "read" && <p className="text-muted-foreground mt-1 text-sm">{sentence.ko}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-1">
        {listen.status === "listening" ? (
          <Button size="sm" variant="destructive" onClick={listen.stop}>
            <Square /> 말하기 끝
          </Button>
        ) : listen.status === "finishing" ? (
          <Button size="sm" disabled>
            <Loader2 className="animate-spin" /> 확인 중
          </Button>
        ) : listen.status === "done" ? (
          <Button size="sm" variant="outline" onClick={listen.start}>
            <RotateCcw /> 다시 말하기
          </Button>
        ) : (
          <Button size="sm" onClick={listen.start}>
            <Mic /> 말하기
          </Button>
        )}
        {showEnglish && <ListenButtons text={sentence.en} />}
        {mode === "recall" && !showEnglish && (
          <Button size="sm" variant="ghost" onClick={() => setRevealed(true)}>
            <Eye /> 정답 보기
          </Button>
        )}
        <SaveSentenceButton sentence={sentence} source={source} />
      </div>

      {listen.status === "listening" && <p className="text-primary mt-2 text-sm">듣고 있어요. 다 말한 뒤 &quot;말하기 끝&quot;을 누르세요.</p>}
      {listen.status === "done" && listen.issue && listen.issue !== "empty" && <p className="text-warning mt-2 text-sm">{STT_ISSUE_MESSAGES[listen.issue]}</p>}
      {listen.status === "done" && !listen.heard && listen.issue === "empty" && <p className="text-warning mt-2 text-sm">소리가 인식되지 않았어요. 마이크 가까이에서 다시 말해 보세요.</p>}
      {result && (
        <div className="mt-2 space-y-1 text-sm">
          <p>
            인식된 말: <span lang="en">&quot;{listen.heard}&quot;</span>
          </p>
          <p className="text-muted-foreground">
            목표 문장 단어 중 {Math.round(result.ratio * 100)}%가 인식됐어요. 빨간 밑줄 단어를 다시 연습해 보세요. (발음 점수가 아니라 브라우저가 알아들은 단어 비교입니다)
          </p>
        </div>
      )}
    </div>
  );
}
