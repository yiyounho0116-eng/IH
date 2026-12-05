/**
 * Thin wrapper around the browser's built-in Web Speech API (free, no API key).
 * Chrome and Edge send audio to their own speech service; Firefox has no support.
 */

type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; length: number; [index: number]: RecognitionAlternative };
type RecognitionEvent = { resultIndex: number; results: { length: number; [index: number]: RecognitionResult } };
type RecognitionErrorEvent = { error: string };

export type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type Ctor = new () => SpeechRecognitionLike;

export function getSpeechRecognition(): Ctor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type SttIssue = "unsupported" | "permission" | "network" | "audio" | "empty";

export const STT_ISSUE_MESSAGES: Record<SttIssue, string> = {
  unsupported: "이 브라우저는 무료 음성 인식을 지원하지 않습니다. Chrome이나 Edge를 쓰면 자동으로 받아 적습니다.",
  permission: "브라우저가 음성 인식을 허용하지 않았습니다. 사이트 설정에서 마이크를 허용한 뒤 다시 녹음해 주세요.",
  network: "음성 인식 서비스에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 녹음해 주세요.",
  audio: "이 기기에서는 녹음과 음성 인식을 동시에 할 수 없었습니다.",
  empty: "음성이 인식되지 않았습니다.",
};

const FATAL: Record<string, SttIssue> = {
  "not-allowed": "permission",
  "service-not-allowed": "permission",
  network: "network",
  "audio-capture": "audio",
  "language-not-supported": "unsupported",
};

/**
 * Continuous English recognition that survives Chrome's automatic session end
 * (it stops after a pause) by restarting while still active.
 */
export function createLiveTranscriber() {
  const Ctor = getSpeechRecognition();
  let rec: SpeechRecognitionLike | null = null;
  let active = false;
  let finalText = "";
  let interim = "";
  let issue: SttIssue | null = Ctor ? null : "unsupported";
  let restarts = 0;
  let onEnded: (() => void) | null = null;

  const begin = () => {
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-US";
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      let pending = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0]?.transcript ?? "";
        if (res.isFinal) finalText = `${finalText} ${text}`;
        else pending += text;
      }
      interim = pending;
    };
    r.onerror = (e) => {
      const fatal = FATAL[e.error];
      if (fatal) {
        issue = fatal;
        active = false;
      }
    };
    r.onend = () => {
      // Keep words that were heard but not finalised before the session ended.
      if (interim) {
        finalText = `${finalText} ${interim}`;
        interim = "";
      }
      if (active && restarts < 50) {
        restarts += 1;
        try {
          begin();
          return;
        } catch {
          active = false;
        }
      }
      rec = null;
      onEnded?.();
    };
    rec = r;
    r.start();
  };

  return {
    supported: Boolean(Ctor),
    start() {
      if (!Ctor) return;
      active = true;
      try {
        begin();
      } catch {
        active = false;
        issue = "audio";
      }
    },
    /** Stops listening and resolves with the transcript once the last result arrived. */
    finish(timeoutMs = 2500): Promise<{ transcript: string; issue: SttIssue | null }> {
      active = false;
      const done = () => {
        const transcript = `${finalText} ${interim}`.replace(/\s+/g, " ").trim();
        return { transcript, issue: issue ?? (transcript ? null : "empty") };
      };
      if (!rec) return Promise.resolve(done());
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          onEnded = null;
          rec?.abort();
          resolve(done());
        }, timeoutMs);
        onEnded = () => {
          clearTimeout(timer);
          resolve(done());
        };
        rec!.stop();
      });
    },
    abort() {
      active = false;
      onEnded = null;
      rec?.abort();
      rec = null;
    },
  };
}
