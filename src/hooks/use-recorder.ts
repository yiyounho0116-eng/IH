"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_RECORDING_SEC } from "@/features/recording/validation";
import { createLiveTranscriber, type SttIssue } from "@/features/recording/speech-recognition";

export type RecorderStatus = "idle" | "requesting" | "recording" | "finishing" | "stopped" | "error";
export type RecorderErrorCode = "unsupported" | "permission_denied" | "no_device" | "device_busy" | "recorder_error" | "empty";

const ERROR_MESSAGES: Record<RecorderErrorCode, string> = {
  unsupported: "이 브라우저는 녹음을 지원하지 않습니다. 최신 Chrome, Edge, Safari에서 HTTPS 또는 localhost로 접속해 주세요.",
  permission_denied: "마이크 권한이 거부되었습니다. 주소창의 사이트 설정에서 마이크를 허용한 뒤 다시 시도해 주세요.",
  no_device: "사용 가능한 마이크를 찾지 못했습니다. 마이크 연결을 확인해 주세요.",
  device_busy: "다른 앱이 마이크를 사용 중입니다. 다른 앱을 종료하고 다시 시도해 주세요.",
  recorder_error: "녹음 중 오류가 발생했습니다. 다시 녹음해 주세요.",
  empty: "녹음된 소리가 없습니다. 다시 녹음해 주세요.",
};

const PREFERRED_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return undefined;
  return PREFERRED_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
}

/**
 * Microphone recording with MediaRecorder. With `transcribe`, the browser's built-in
 * speech recognition runs alongside and its transcript is ready when status becomes "stopped".
 */
export function useRecorder(opts: { maxSec?: number; transcribe?: boolean } = {}) {
  const maxSec = opts.maxSec ?? MAX_RECORDING_SEC;
  const transcribe = opts.transcribe ?? false;
  const [transcript, setTranscript] = useState("");
  const [sttIssue, setSttIssue] = useState<SttIssue | null>(null);
  const transcriberRef = useRef<ReturnType<typeof createLiveTranscriber> | null>(null);
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<{ code: RecorderErrorCode; message: string } | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef(0);

  const releaseStream = useCallback(() => {
    transcriberRef.current?.abort();
    transcriberRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const fail = useCallback(
    (code: RecorderErrorCode) => {
      releaseStream();
      setError({ code, message: ERROR_MESSAGES[code] });
      setStatus("error");
    },
    [releaseStream],
  );

  const stop = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  }, []);

  const start = useCallback(async () => {
    setError(null);
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      fail("unsupported");
      return;
    }
    if (url) URL.revokeObjectURL(url);
    setUrl(null);
    setBlob(null);
    setElapsed(0);
    setTranscript("");
    setSttIssue(null);
    setStatus("requesting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      const name = (e as DOMException)?.name;
      if (name === "NotAllowedError" || name === "SecurityError") fail("permission_denied");
      else if (name === "NotFoundError" || name === "OverconstrainedError") fail("no_device");
      else if (name === "NotReadableError" || name === "AbortError") fail("device_busy");
      else fail("recorder_error");
      return;
    }
    streamRef.current = stream;
    const mimeType = pickMimeType();
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64_000 });
    } catch {
      fail("unsupported");
      return;
    }
    chunksRef.current = [];
    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    rec.onerror = () => fail("recorder_error");
    rec.onstop = async () => {
      durationRef.current = (performance.now() - startedAtRef.current) / 1000;
      const transcriber = transcriberRef.current;
      transcriberRef.current = null;
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      if (transcriber) {
        setStatus("finishing");
        const stt = await transcriber.finish();
        if (recorderRef.current !== rec) return; // reset or restarted meanwhile
        setTranscript(stt.transcript);
        setSttIssue(stt.issue);
      }
      releaseStream();
      const type = rec.mimeType || mimeType || "audio/webm";
      const out = new Blob(chunksRef.current, { type });
      if (out.size === 0) {
        fail("empty");
        return;
      }
      setElapsed(durationRef.current);
      setBlob(out);
      setUrl(URL.createObjectURL(out));
      setStatus("stopped");
    };
    recorderRef.current = rec;
    rec.start(1000);
    if (transcribe) {
      const transcriber = createLiveTranscriber();
      transcriberRef.current = transcriber;
      if (transcriber.supported) transcriber.start();
    }
    startedAtRef.current = performance.now();
    setStatus("recording");
    timerRef.current = setInterval(() => {
      const sec = (performance.now() - startedAtRef.current) / 1000;
      setElapsed(sec);
      if (sec >= maxSec) stop();
    }, 200);
  }, [fail, maxSec, releaseStream, stop, transcribe, url]);

  const reset = useCallback(() => {
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (rec && rec.state !== "inactive") {
      rec.onstop = null;
      rec.stop();
    }
    releaseStream();
    setTranscript("");
    setSttIssue(null);
    if (url) URL.revokeObjectURL(url);
    setUrl(null);
    setBlob(null);
    setElapsed(0);
    setError(null);
    setStatus("idle");
  }, [releaseStream, url]);

  useEffect(() => () => releaseStream(), [releaseStream]);

  return { status, elapsed, blob, url, error, maxSec, transcript, sttIssue, start, stop, reset };
}
