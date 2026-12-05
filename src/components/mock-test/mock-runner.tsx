"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Loader2, RefreshCw, SkipForward } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QuestionCard } from "@/components/practice/question-card";
import { RecorderPanel } from "@/components/recorder/recorder-panel";
import { useRecorder } from "@/hooks/use-recorder";
import { useSpeechSupport } from "@/hooks/use-speech-support";
import { analyzeSpeech } from "@/features/recording/audio-analysis";
import { validateAudio } from "@/features/recording/validation";
import { apiFetch, ClientApiError, uploadAnswer } from "@/features/recording/upload";
import type { MockQuestion } from "@/features/mock-test/build";
import { formatDuration } from "@/lib/utils";

/**
 * Test-mode runner. Deliberately shows no transcript, feedback, correction,
 * translation or sample answer until the whole test is submitted.
 */
export function MockRunner({ testId, questions, answeredIndexes, startedAt }: { testId: string; questions: MockQuestion[]; answeredIndexes: number[]; startedAt: string }) {
  const router = useRouter();
  const recorder = useRecorder({ maxSec: 180, transcribe: true });
  const speechSupported = useSpeechSupport();
  const [answered, setAnswered] = useState<Set<number>>(new Set(answeredIndexes));
  const firstOpen = questions.findIndex((_, i) => !answeredIndexes.includes(i));
  const [index, setIndex] = useState(firstOpen === -1 ? questions.length - 1 : firstOpen);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const answerIds = useRef(new Map<number, string>());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const totalElapsed = (now - new Date(startedAt).getTime()) / 1000;

  const goNext = () => {
    recorder.reset();
    setError(null);
    if (!isLast) setIndex(index + 1);
  };

  const saveAndNext = async () => {
    if (!recorder.blob) return;
    const check = validateAudio({ size: recorder.blob.size, type: recorder.blob.type, durationSec: recorder.elapsed });
    if (!check.ok) {
      setError(check.message);
      return;
    }
    if (!answerIds.current.has(index)) answerIds.current.set(index, crypto.randomUUID());
    setSaving(true);
    setError(null);
    try {
      const speechMetrics = await analyzeSpeech(recorder.blob);
      await uploadAnswer({
        blob: recorder.blob,
        answerId: answerIds.current.get(index)!,
        questionId: question.id,
        durationSec: recorder.elapsed,
        speechMetrics,
        mockTestId: testId,
        questionIndex: index,
        transcript: recorder.transcript,
      });
      setAnswered((prev) => new Set(prev).add(index));
      goNext();
    } catch (e) {
      const err = e instanceof ClientApiError ? e : null;
      setError(err?.body.message ?? "답변을 저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      const res = await apiFetch<{ status: string; failed: number }>(`/api/mock-tests/${testId}/submit`, { method: "POST" }, 0);
      if (res.failed) toast.warning(`${res.failed}개 답변은 평가하지 못했습니다. 리포트에서 다시 제출할 수 있습니다.`);
      router.push(`/mock-test/${testId}/report`);
    } catch (e) {
      setSubmitting(false);
      toast.error(e instanceof ClientApiError ? e.body.message : "제출에 실패했습니다. 답변은 저장되어 있으니 다시 시도해 주세요.");
    }
  };

  if (submitting) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <Loader2 className="text-primary size-8 animate-spin" />
          <p className="font-medium">답변 {answered.size}개를 평가하고 종합 리포트를 만드는 중입니다</p>
          <p className="text-muted-foreground text-sm">문항 수에 따라 1~3분 정도 걸릴 수 있습니다. 이 화면을 닫지 마세요.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm">
          <span className="font-semibold">Question {index + 1}</span>
          <span className="text-muted-foreground"> / {questions.length} · 답변 {answered.size}개 저장됨</span>
        </div>
        <div className="text-muted-foreground font-mono text-sm tabular-nums">총 경과 {formatDuration(totalElapsed)}</div>
      </div>
      <Progress value={((index + (answered.has(index) ? 1 : 0)) / questions.length) * 100} aria-label="진행률" />

      <QuestionCard key={question.id} question={question} label={`Q${index + 1}`} initiallyVisible={false} maxPlays={2} showMeta={false} />

      <Card>
        <CardHeader>
          <CardTitle>답변 녹음</CardTitle>
          <CardDescription>실전 모드: 녹음 재생과 피드백 없이 다음 문항으로 넘어갑니다.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {answered.has(index) && recorder.status === "idle" && (
            <Alert variant="info">
              <AlertDescription>이 문항은 이미 답변이 저장되었습니다. 다시 녹음하면 새 답변으로 바뀝니다.</AlertDescription>
            </Alert>
          )}
          {!speechSupported && (
            <Alert variant="warning">
              <AlertDescription>이 브라우저는 무료 음성 인식을 지원하지 않아 답변을 평가할 수 없습니다. Chrome이나 Edge에서 응시해 주세요.</AlertDescription>
            </Alert>
          )}
          <RecorderPanel recorder={recorder} disabled={saving || !speechSupported} allowPlayback={false} allowDownload={false} hint="질문을 듣고 준비되면 녹음을 시작하세요." />
          {recorder.status === "stopped" && !recorder.transcript && (
            <Alert variant="warning">
              <AlertDescription>음성이 인식되지 않았습니다. 다시 녹음해 주세요. 그대로 저장하면 이 문항은 평가되지 않습니다.</AlertDescription>
            </Alert>
          )}
          {error && (
            <Alert variant="destructive">
              <AlertDescription className="flex flex-wrap items-center gap-2">
                {error}
                {recorder.blob && (
                  <Button size="sm" variant="outline" onClick={saveAndNext}>
                    <RefreshCw /> 다시 시도
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            {!isLast && recorder.status !== "recording" && recorder.status !== "finishing" && (
              <Button variant="ghost" onClick={goNext} disabled={saving}>
                <SkipForward /> 건너뛰기
              </Button>
            )}
            {recorder.status === "stopped" && (
              <Button onClick={saveAndNext} disabled={saving}>
                {saving ? <Loader2 className="animate-spin" /> : <ChevronRight />}
                {saving ? "저장 중..." : isLast ? "답변 저장" : "저장하고 다음 질문"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant={isLast && answered.has(index) ? "default" : "outline"} disabled={answered.size === 0 || recorder.status === "recording" || recorder.status === "finishing" || saving}>
              시험 종료 및 전체 제출
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>시험을 종료하고 제출할까요?</DialogTitle>
              <DialogDescription>
                {questions.length}문항 중 {answered.size}개 답변이 저장되었습니다. 제출 후에는 답변을 바꿀 수 없고, 저장된 답변만 평가됩니다.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">계속 응시</Button>
              </DialogClose>
              <Button onClick={submit}>제출하고 리포트 받기</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
