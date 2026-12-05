"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createLiveTranscriber, type SttIssue } from "@/features/recording/speech-recognition";

/** Short speaking attempt with the browser's speech recognition only (no audio upload). */
export function useListen() {
  const [status, setStatus] = useState<"idle" | "listening" | "finishing" | "done">("idle");
  const [heard, setHeard] = useState("");
  const [issue, setIssue] = useState<SttIssue | null>(null);
  const ref = useRef<ReturnType<typeof createLiveTranscriber> | null>(null);

  const start = useCallback(() => {
    ref.current?.abort();
    const t = createLiveTranscriber();
    ref.current = t;
    setHeard("");
    setIssue(null);
    if (!t.supported) {
      setIssue("unsupported");
      setStatus("done");
      return;
    }
    t.start();
    setStatus("listening");
  }, []);

  const stop = useCallback(async () => {
    const t = ref.current;
    if (!t) return;
    setStatus("finishing");
    const res = await t.finish();
    if (ref.current !== t) return;
    ref.current = null;
    setHeard(res.transcript);
    setIssue(res.issue);
    setStatus("done");
  }, []);

  const reset = useCallback(() => {
    ref.current?.abort();
    ref.current = null;
    setHeard("");
    setIssue(null);
    setStatus("idle");
  }, []);

  useEffect(() => () => ref.current?.abort(), []);

  return { status, heard, issue, start, stop, reset };
}
