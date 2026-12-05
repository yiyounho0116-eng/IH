"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch, ClientApiError } from "@/features/recording/upload";
import { AudioPlayback } from "./audio-playback";

const STATUS_LABEL: Record<string, string> = {
  uploaded: "녹음 저장됨 · 음성 인식 전",
  transcribing: "음성 인식 중",
  transcribed: "음성 인식 완료 · 평가 전",
  stt_failed: "음성 인식 실패",
  evaluating: "평가 중",
  eval_failed: "평가 실패",
};

/** Shown for an answer without an evaluation: lets the user resume the pipeline. */
export function PendingAnswer({ answerId, status, transcript, errorMessage }: { answerId: string; status: string; transcript: string | null; errorMessage: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | "stt" | "eval">(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (kind: "stt" | "eval") => {
    setBusy(kind);
    setError(null);
    try {
      await apiFetch(`/api/answers/${answerId}/${kind === "stt" ? "transcribe" : "evaluate"}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      router.refresh();
    } catch (e) {
      setError(e instanceof ClientApiError ? e.body.message : "요청에 실패했습니다.");
    } finally {
      setBusy(null);
    }
  };

  const needsStt = !transcript;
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
        <div className="flex flex-wrap gap-2">
          {needsStt ? (
            <Button onClick={() => run("stt")} disabled={busy !== null}>
              {busy === "stt" ? <Loader2 className="animate-spin" /> : <RefreshCw />} 음성 인식 다시 시도
            </Button>
          ) : (
            <Button onClick={() => run("eval")} disabled={busy !== null}>
              {busy === "eval" ? <Loader2 className="animate-spin" /> : <Sparkles />} AI 평가 받기
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
