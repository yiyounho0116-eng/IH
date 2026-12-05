"use client";

import { useState } from "react";
import { Bookmark, BookmarkCheck, Snail, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSpeech } from "@/hooks/use-speech";
import { saveReviewSentence } from "@/features/learning/client";
import type { Sentence } from "@/features/learning/types";
import { cn } from "@/lib/utils";

/** Listen to a sentence at normal or slow speed. */
export function ListenButtons({ text, size = "sm" }: { text: string; size?: "sm" | "default" }) {
  const { supported, speak } = useSpeech();
  if (!supported) return null;
  // Placeholders like [장소] are not read aloud.
  const spoken = text.replace(/\[[^\]]*\]/g, "something");
  return (
    <span className="inline-flex gap-1">
      <Button type="button" variant="outline" size={size} onClick={() => speak(spoken)} aria-label="듣기">
        <Volume2 /> 듣기
      </Button>
      <Button type="button" variant="ghost" size={size} onClick={() => speak(spoken, undefined, 0.7)} aria-label="천천히 듣기">
        <Snail /> 천천히
      </Button>
    </span>
  );
}

/** "다시 볼 문장" toggle. */
export function SaveSentenceButton({ sentence, source, initiallySaved = false }: { sentence: Sentence; source: string; initiallySaved?: boolean }) {
  const [saved, setSaved] = useState(initiallySaved);
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={busy}
      aria-pressed={saved}
      onClick={async () => {
        setBusy(true);
        try {
          await saveReviewSentence(sentence.en, sentence.ko, source, !saved);
          setSaved(!saved);
          toast.success(saved ? "다시 볼 문장에서 뺐습니다." : "다시 볼 문장에 저장했습니다.");
        } catch {
          toast.error("저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {saved ? <BookmarkCheck className="text-primary" /> : <Bookmark />}
      {saved ? "저장됨" : "다시 볼 문장"}
    </Button>
  );
}

/** English sentence on top, Korean meaning clearly separated below, optional word notes. */
export function SentenceCard({ sentence, source, className, showSave = true }: { sentence: Sentence; source: string; className?: string; showSave?: boolean }) {
  return (
    <div className={cn("rounded-lg border p-4", className)}>
      <p className="text-lg leading-relaxed font-medium" lang="en">
        {sentence.en}
      </p>
      <p className="text-muted-foreground mt-1 text-sm">{sentence.ko}</p>
      {sentence.words && sentence.words.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {sentence.words.map((w) => (
            <li key={w.word} className="bg-muted rounded px-2 py-0.5 text-xs">
              <span className="font-medium" lang="en">
                {w.word}
              </span>{" "}
              <span className="text-muted-foreground">{w.meaning}</span>
            </li>
          ))}
        </ul>
      )}
      {sentence.note && <p className="text-accent-foreground bg-accent mt-3 rounded px-2 py-1 text-xs">{sentence.note}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-1">
        <ListenButtons text={sentence.en} />
        {showSave && <SaveSentenceButton sentence={sentence} source={source} />}
      </div>
    </div>
  );
}
