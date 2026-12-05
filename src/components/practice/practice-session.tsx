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
import { useSpeechSupport } from "@/hooks/use-speech-support";
import { STT_ISSUE_MESSAGES, type SttIssue } from "@/features/recording/speech-recognition";
import { analyzeSpeech } from "@/features/recording/audio-analysis";
import { validateAudio } from "@/features/recording/validation";
import { apiFetch, ClientApiError, uploadAnswer } from "@/features/recording/upload";
import type { Question } from "@/features/questions/data";
import type { EvaluationResult } from "@/features/evaluation/schema";

type Phase = "record" | "uploading" | "transcribed" | "evaluating";

export function PracticeSession({
  question,
  retryOf,
  aiAvailable,
  onEvaluated,
  hideQuestion = false,
}: {
  question: Question;
  retryOf: { id: string; total: number | null } | null;
  aiAvailable: boolean;
  /** When set (Learning Mode), stay on this screen and hand the result over instead of opening Feedback. */
  onEvaluated?: (answerId: string, result: EvaluationResult) => void;
  hideQuestion?: boolean;
}) {
  const router = useRouter();
  const recorder = useRecorder({ transcribe: true });
  const speechSupported = useSpeechSupport();
  const [sttNote, setSttNote] = useState<SttIssue | null>(null);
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
        transcript: recorder.transcript,
      });
      setTranscript(res.transcript ?? "");
      setOriginalTranscript(res.transcript ?? "");
      setSttNote(res.transcript ? null : recorder.sttIssue ?? "empty");
      setPhase("transcribed");
    } catch (err) {
      setPhase("record");
      const e = err instanceof ClientApiError ? err : null;
      setError({ message: e?.body.message ?? "업로드에 실패했습니다.", retry: e?.retryable !== false ? submitRecording : undefined });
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
      const res = await apiFetch<{ result: EvaluationResult }>(`/api/answers/${answerIdRef.current}/evaluate`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ transcript: text }),
      });
      toast.success("평가가 완료되었습니다.");
      if (onEvaluated) {
        onEvaluated(answerIdRef.current, res.result);
        return;
      }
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
    setSttNote(null);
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
        {!hideQuestion && <QuestionCard question={question} />}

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
                  <Send /> 제출하기
                </Button>
              </div>
            )}
            {phase === "uploading" && (
              <p className="text-muted-foreground flex items-center justify-center gap-2 text-sm">
                <Loader2 className="size-4 animate-spin" /> 녹음 파일을 저장하는 중...
              </p>
            )}
            {!speechSupported && phase === "record" && (
              <Alert variant="warning">
                <AlertDescription>{STT_ISSUE_MESSAGES.unsupported} 지금 브라우저에서도 녹음은 되고, 제출 후 답변을 직접 입력하면 평가받을 수 있습니다.</AlertDescription>
              </Alert>
            )}
            {!aiAvailable && phase === "record" && (
              <Alert variant="warning">
                <AlertDescription>서버에 Gemini API 키가 설정되지 않아 AI 평가는 할 수 없습니다. 녹음 저장과 음성 인식은 동작합니다.</AlertDescription>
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
                {sttNote && (
                  <Alert variant="warning">
                    <AlertDescription>{STT_ISSUE_MESSAGES[sttNote]} 아래 칸에 말한 내용을 영어로 직접 입력하거나, 다시 녹음해 주세요.</AlertDescription>
                  </Alert>
                )}
                <Textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={10} disabled={phase === "evaluating"} aria-label="인식된 답변" placeholder={sttNote ? "I usually go to the park near my house..." : undefined} />
                <div className="flex flex-wrap gap-2">
                  <Button onClick={evaluate} disabled={phase === "evaluating" || !transcript.trim() || !aiAvailable}>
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
