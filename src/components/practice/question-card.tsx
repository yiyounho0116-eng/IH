"use client";

import { Eye, EyeOff, Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { QUESTION_TYPE_META, topicLabel, type Question } from "@/features/questions/data";
import { useSpeech } from "@/hooks/use-speech";

export function QuestionCard({
  question,
  label,
  initiallyVisible = true,
  maxPlays,
  showMeta = true,
}: {
  question: Pick<Question, "type" | "topic" | "text">;
  label?: string;
  initiallyVisible?: boolean;
  maxPlays?: number;
  showMeta?: boolean;
}) {
  const { supported, speaking, speak, cancel } = useSpeech();
  const [visible, setVisible] = useState(initiallyVisible);
  const [plays, setPlays] = useState(0);
  const canPlay = maxPlays == null || plays < maxPlays;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {label && <span className="text-sm font-semibold">{label}</span>}
          {showMeta && <Badge variant="accent">{QUESTION_TYPE_META[question.type].label}</Badge>}
          {showMeta && <Badge variant="secondary">{topicLabel(question.topic)}</Badge>}
        </div>
        <div className="flex gap-1">
          {supported ? (
            <Button
              variant="outline"
              size="sm"
              disabled={!speaking && !canPlay}
              onClick={() => {
                if (speaking) return cancel();
                setPlays((p) => p + 1);
                speak(question.text);
              }}
            >
              {speaking ? <VolumeX /> : <Volume2 />}
              {speaking ? "정지" : maxPlays != null ? `질문 듣기 (${Math.max(0, maxPlays - plays)}회 남음)` : "질문 듣기"}
            </Button>
          ) : (
            <span className="text-muted-foreground text-xs">이 브라우저는 음성 재생을 지원하지 않습니다</span>
          )}
          <Button variant="ghost" size="sm" onClick={() => setVisible((v) => !v)} aria-pressed={visible}>
            {visible ? <EyeOff /> : <Eye />}
            {visible ? "텍스트 숨기기" : "텍스트 보기"}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {visible ? (
          <p className="text-lg leading-relaxed">{question.text}</p>
        ) : (
          <p className="text-muted-foreground text-sm">질문 텍스트가 숨겨져 있습니다. 듣기로 연습해 보세요.</p>
        )}
      </CardContent>
    </Card>
  );
}
