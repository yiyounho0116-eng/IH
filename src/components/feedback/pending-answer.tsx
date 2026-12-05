"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, ClientApiError } from "@/features/recording/upload";
import { AudioPlayback } from "./audio-playback";

const STATUS_LABEL: Record<string, string> = {
  uploaded: "녹음 저장됨 · 답변 텍스트 없음",
  transcribing: "음성 인식 중",
  transcribed: "음성 인식 완료 · 평가 전",
  stt_failed: "음성이 인식되지 않음",
  evaluating: "평가 중",
  eval_failed: "평가 실패",
};

/** Shown for an answer without an evaluation: lets the user resume the pipeline. */
export function PendingAnswer({
  answerId,
  mode,
  status,
  transcript,
  errorMessage,
}: {
  answerId: string;
  mode: string;
  status: string;
  transcript: string | null;
  errorMessage: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typed, setTyped] = useState("");

  const needsText = !transcript;
  const canType = needsText && mode !== "mock";

  const evaluate = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/api/answers/${answerId}/evaluate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(canType ? { transcript: typed.trim() } : {}),
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? e.body.message : "요청에 실패했습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>아직 평가되지 않은 답변</CardTitle>
        <CardDescription>상태: {STATUS_LABEL[status] ?? status}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {transcript && <p className="bg-muted rounded-md p-3 text-sm whitespace-pre-wrap">{transcript}</p>}
        <AudioPlayback answerId={answerId} />
        {(errorMessage || error) && (
          <Alert variant="destructive">
            <AlertTitle>오류</AlertTitle>
            <AlertDescription>{error ?? errorMessage}</AlertDescription>
          </Alert>
        )}
        {canType && (
          <div className="space-y-2">
            <p className="text-muted-foreground text-sm">녹음을 들으면서 말한 내용을 영어로 그대로 입력하면 평가받을 수 있습니다. 문법 실수도 고치지 말고 그대로 적어 주세요.</p>
            <Textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={8} aria-label="답변 직접 입력" disabled={busy} />
          </div>
        )}
        {needsText && !canType ? (
          <p className="text-muted-foreground text-sm">실전 모드 답변은 음성이 인식되지 않으면 평가할 수 없습니다.</p>
        ) : (
          <Button onClick={evaluate} disabled={busy || (canType && !typed.trim())}>
            {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} AI 평가 받기
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
