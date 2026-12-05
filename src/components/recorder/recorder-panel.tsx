"use client";

import { Download, Mic, RotateCcw, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { cn, formatDuration } from "@/lib/utils";
import { extensionFor } from "@/features/recording/validation";
import type { useRecorder } from "@/hooks/use-recorder";

type Recorder = ReturnType<typeof useRecorder>;

/**
 * Chrome's MediaRecorder writes WebM without a duration, so the player shows no length.
 * Seeking far ahead once makes the browser compute it.
 */
function fixWebmDuration(e: React.SyntheticEvent<HTMLAudioElement>) {
  const a = e.currentTarget;
  if (a.duration !== Infinity) return;
  const reset = () => {
    a.removeEventListener("timeupdate", reset);
    a.currentTime = 0;
  };
  a.addEventListener("timeupdate", reset);
  a.currentTime = 1e101;
}

/** Record / stop / play back / re-record / save-to-device controls. */
export function RecorderPanel({
  recorder,
  disabled,
  allowPlayback = true,
  allowDownload = true,
  hint,
}: {
  recorder: Recorder;
  disabled?: boolean;
  allowPlayback?: boolean;
  allowDownload?: boolean;
  hint?: string;
}) {
  const { status, elapsed, maxSec, url, blob, error } = recorder;
  const recording = status === "recording";
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-3 py-2">
        <div className={cn("font-mono text-4xl tabular-nums", recording && "text-primary")} aria-live="polite">
          {formatDuration(elapsed)}
          <span className="text-muted-foreground ml-2 text-base">/ {formatDuration(maxSec)}</span>
        </div>
        <Progress value={(elapsed / maxSec) * 100} className="max-w-sm" aria-label="녹음 시간" />
        <p className="text-muted-foreground h-5 text-sm">
          {status === "idle" && (hint ?? "준비되면 녹음을 시작하세요.")}
          {status === "requesting" && "마이크 권한을 요청하고 있습니다..."}
          {recording && (
            <span className="inline-flex items-center gap-2">
              <span className="bg-destructive size-2 rounded-full" aria-hidden /> 녹음 중
            </span>
          )}
          {status === "finishing" && "받아 적은 내용을 정리하는 중..."}
          {status === "stopped" && (allowPlayback ? "녹음이 끝났습니다. 들어보고 제출하거나 다시 녹음하세요." : "녹음이 끝났습니다. 저장하거나 다시 녹음하세요.")}
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap justify-center gap-2">
        {(status === "idle" || status === "error" || status === "requesting") && (
          <Button size="lg" onClick={recorder.start} disabled={disabled || status === "requesting"}>
            <Mic /> {status === "error" ? "다시 시도" : "녹음 시작"}
          </Button>
        )}
        {recording && (
          <Button size="lg" variant="destructive" onClick={recorder.stop}>
            <Square /> 녹음 중지
          </Button>
        )}
        {status === "stopped" && (
          <Button variant="outline" onClick={recorder.start} disabled={disabled}>
            <RotateCcw /> 다시 녹음
          </Button>
        )}
        {status === "stopped" && allowDownload && url && blob && (
          <Button asChild variant="ghost">
            <a href={url} download={`opic-answer-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${extensionFor(blob.type)}`}>
              <Download /> 기기에 저장
            </a>
          </Button>
        )}
      </div>

      {status === "stopped" && allowPlayback && url && (
        <audio controls src={url} className="w-full" aria-label="내 녹음 재생" onLoadedMetadata={fixWebmDuration}>
          <track kind="captions" />
        </audio>
      )}
    </div>
  );
}
