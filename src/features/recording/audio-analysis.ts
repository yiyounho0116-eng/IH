import type { SpeechMetrics } from "./types";

const FRAME_SEC = 0.05;
const LONG_PAUSE_SEC = 2;

/**
 * Measures speaking time and pauses from the recorded signal (browser only).
 * Returns null if the audio cannot be decoded, so the evaluator never guesses.
 */
export async function analyzeSpeech(blob: Blob): Promise<SpeechMetrics | null> {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    void ctx.close();
    return computeSpeechMetrics(buffer.getChannelData(0), buffer.sampleRate);
  } catch {
    return null;
  }
}

/** Pure part, unit-tested: RMS per 50 ms frame with an adaptive silence threshold. */
export function computeSpeechMetrics(samples: Float32Array, sampleRate: number): SpeechMetrics | null {
  const frameLen = Math.max(1, Math.floor(sampleRate * FRAME_SEC));
  const frames: number[] = [];
  for (let i = 0; i + frameLen <= samples.length; i += frameLen) {
    let sum = 0;
    for (let j = i; j < i + frameLen; j++) sum += samples[j] * samples[j];
    frames.push(Math.sqrt(sum / frameLen));
  }
  if (frames.length < 20) return null;
  const sorted = [...frames].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)];
  const peak = sorted[Math.floor(sorted.length * 0.95)];
  if (peak < 0.005) return null; // effectively silent recording
  const threshold = Math.max(0.004, floor + (peak - floor) * 0.15);
  const voiced = frames.map((v) => v > threshold);

  const first = voiced.indexOf(true);
  const last = voiced.lastIndexOf(true);
  if (first === -1) return null;

  let speakingFrames = 0;
  let longPauses = 0;
  let longest = 0;
  let run = 0;
  for (let i = first; i <= last; i++) {
    if (voiced[i]) {
      speakingFrames++;
      if (run > 0) {
        const sec = run * FRAME_SEC;
        if (sec >= LONG_PAUSE_SEC) longPauses++;
        longest = Math.max(longest, sec);
        run = 0;
      }
    } else run++;
  }
  const duration = samples.length / sampleRate;
  const speaking = speakingFrames * FRAME_SEC;
  const round1 = (n: number) => Math.round(n * 10) / 10;
  return {
    duration_sec: round1(duration),
    speaking_time_sec: round1(speaking),
    silence_ratio: Math.round((1 - speaking / duration) * 100) / 100,
    long_pause_count: longPauses,
    longest_pause_sec: round1(longest),
  };
}
