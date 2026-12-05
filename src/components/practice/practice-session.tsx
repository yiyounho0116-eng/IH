"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { QuestionCard } from "./question-card";
import { RecorderPanel } from "@/components/recorder/recorder-panel";
import { useRecorder } from "@/hooks/use-recorder";
import { analyzeSpeech } from "@/features/recording/audio-analysis";
import { validateAudio } from "@/features/recording/validation";
import { apiFetch, ClientApiError, uploadAnswer } from "@/features/recording/upload";
import type { Question } from "@/features/questions/data";

type Phase = "record" | "uploading" | "transcribed" | "evaluating";

export function PracticeSession({
  question,
  retryOf,
  sttAvailable,
}: {
  question: Question;
  retryOf: { id: string; total: number | null } | null;
  sttAvailable: boolean;
}) {
  const router = useRouter();
  const recorder = useRecorder();
  const [phase, setPhase] = useState<Phase>("record");
  const [transcript, setTranscript] = useState("");
  const [originalTranscript, setOriginalTranscript] = useState("");
  const [error, setError] = useState<{ message: string; retry?: () => void; saved?: boolean } | null>(null);
  const answerIdRef = useRef<string | null>(null);

  const submitRecording = async () => {
    if (!recorder.blob) return;
    const durationSec = recorder.elapsed;
    const check = validateAudio({ size: recorder.blob.size, type: recorder.blob.type, durationSec });
    if (!check.ok) {
      setError({ message: check.message });
      return;
    }
    answerIdRef.current ??= crypto.randomUUID();
    setError(null);
    setPhase("uploading");
    try {
      const speechMetrics = await analyzeSpeech(recorder.blob);
      const res = await uploadAnswer({
        blob: recorder.blob,
        answerId: answerIdRef.current,
        questionId: question.id,
        durationSec,
        speechMetrics,
        retryOf: retryOf?.id,
      });
      setTranscript(res.transcript ?? "");
      setOriginalTranscript(res.transcript ?? "");
      setPhase("transcribed");
    } catch (err) {
      setPhase("record");
      const e = err instanceof ClientApiError ? err : null;
      if (e?.body.code === "OPENAI_NOT_CONFIGURED") {
        setError({ message: e.body.message, saved: true });
        return;
      }
      if (e?.body.saved && e.body.answerId) {
        // Audio is stored: retry only the speech-to-text step.
        setError({ message: e.body.message, saved: true, retry: retryTranscribe });
        return;
      }
      setError({ message: e?.body.message ?? "업로드에 실패했습니다.", retry: e?.retryable !== false ? submitRecording : undefined });
    }
  };

  const retryTranscribe = async () => {
    if (!answerIdRef.current) return;
    setError(null);
    setPhase("uploading");
    try {
      const res = await apiFetch<{ transcript: string }>(`/api/answers/${answerIdRef.current}/transcribe`, { method: "POST" });
      setTranscript(res.transcript);
      setOriginalTranscript(res.transcript);
      setPhase("transcribed");
    } catch (err) {
      setPhase("record");
      const e = err instanceof ClientApiError ? err : null;
      setError({ message: e?.body.message ?? "음성 인식에 실패했습니다.", saved: true, retry: retryTranscribe });
    }
  };

  const evaluate = async () => {
    if (!answerIdRef.current) return;
    const text = transcript.trim();
    if (!text) {
      setError({ message: "평가할 텍스트가 비어 있습니다." });
      return;
    }
    setError(null);
    setPhase("evaluating");
    try {
      await apiFetch(`/api/answers/${answerIdRef.current}/evaluate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });
      toast.success("평가가 완료되었습니다.");
      router.push(`/feedback/${answerIdRef.current}`);
    } catch (err) {
      setPhase("transcribed");
      const e = err instanceof ClientApiError ? err : null;
      setError({ message: e?.body.message ?? "AI 평가에 실패했습니다.", retry: evaluate });
    }
  };

  const restart = () => {
    answerIdRef.current = null;
    setTranscript("");
    setOriginalTranscript("");
    setError(null);
    setPhase("record");
    recorder.reset();
  };

  // Next.js keeps visited routes mounted (hidden) for back navigation.
  // Start fresh whenever this screen is hidden so a finished answer is never shown as in progress.
  const restartRef = useRef(restart);
  useEffect(() => {
    restartRef.current = restart;
  });
  useEffect(() => () => restartRef.current(), []);

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        <QuestionCard question={question} />

        {retryOf && (
          <Alert variant="info">
            <AlertTitle>재훈련 모드</AlertTitle>
            <AlertDescription>
              이전 답변{retryOf.total !== null ? `(${retryOf.total}점)` : ""}과 비교해 취약점이 개선되었는지 Progress에서 확인할 수 있습니다.
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle>1. 답변 녹음</CardTitle>
            <CardDescription>최대 3분. 실제 시험처럼 1~2분 분량을 목표로 하세요.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <RecorderPanel recorder={recorder} disabled={phase !== "record"} />
            {recorder.status === "stopped" && phase === "record" && (
              <div className="flex justify-center">
                <Button size="lg" onClick={submitRecording}>
                  <Send /> 제출하고 음성 인식
                </Button>
              </div>
            )}
            {phase === "uploading" && (
              <p className="text-muted-foreground flex items-center justify-center gap-2 text-sm">
                <Loader2 className="size-4 animate-spin" /> 녹음 파일을 저장하고 음성을 텍스트로 변환하는 중...
              </p>
            )}
            {!sttAvailable && phase === "record" && (
              <Alert variant="warning">
                <AlertDescription>서버에 OpenAI API 키가 설정되지 않아 녹음 저장까지만 동작합니다. 음성 인식과 AI 평가는 키 설정 후 사용할 수 있습니다.</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>{error.saved ? "녹음은 저장되었습니다" : "문제가 발생했습니다"}</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>{error.message}</p>
              {error.retry && (
                <Button size="sm" variant="outline" onClick={error.retry}>
                  <RefreshCw /> 다시 시도
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}
      </div>

      <div className="space-y-4 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              2. 인식된 답변 확인
              {transcript !== originalTranscript && <Badge variant="warning">수정됨</Badge>}
            </CardTitle>
            <CardDescription>음성 인식이 잘못 들은 단어만 고치세요. 문법 실수는 그대로 두어야 정확히 평가됩니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {phase === "transcribed" || phase === "evaluating" ? (
              <>
                <Textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={10} disabled={phase === "evaluating"} aria-label="인식된 답변" />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={evaluate} disabled={phase === "evaluating" || !transcript.trim()}>
                    {phase === "evaluating" ? <Loader2 className="animate-spin" /> : <Sparkles />}
                    {phase === "evaluating" ? "AI가 평가하는 중..." : "이 답변으로 AI 평가 받기"}
                  </Button>
                  <Button variant="outline" onClick={restart} disabled={phase === "evaluating"}>
                    처음부터 다시 녹음
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground rounded-md border border-dashed p-6 text-center text-sm">녹음을 제출하면 인식된 영어 텍스트가 여기에 표시됩니다.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
