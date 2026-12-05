import { describe, expect, it } from "vitest";
import { baseMimeType, extensionFor, MAX_AUDIO_BYTES, validateAudio } from "@/features/recording/validation";
import { computeSpeechMetrics } from "@/features/recording/audio-analysis";

describe("audio validation", () => {
  it("accepts webm with codecs and mp4", () => {
    expect(validateAudio({ size: 1000, type: "audio/webm;codecs=opus", durationSec: 30 }).ok).toBe(true);
    expect(validateAudio({ size: 1000, type: "audio/mp4", durationSec: 30 }).ok).toBe(true);
    expect(baseMimeType("audio/webm;codecs=opus")).toBe("audio/webm");
    expect(extensionFor("audio/mp4")).toBe("m4a");
  });
  it("rejects wrong type, empty, too large, too short, too long", () => {
    expect(validateAudio({ size: 1000, type: "video/webm" })).toMatchObject({ ok: false, code: "UNSUPPORTED_TYPE" });
    expect(validateAudio({ size: 0, type: "audio/webm" })).toMatchObject({ ok: false, code: "EMPTY_FILE" });
    expect(validateAudio({ size: MAX_AUDIO_BYTES + 1, type: "audio/webm" })).toMatchObject({ ok: false, code: "FILE_TOO_LARGE" });
    expect(validateAudio({ size: 10, type: "audio/webm", durationSec: 1 })).toMatchObject({ ok: false, code: "TOO_SHORT" });
    expect(validateAudio({ size: 10, type: "audio/webm", durationSec: 400 })).toMatchObject({ ok: false, code: "TOO_LONG" });
  });
});

describe("speech metrics", () => {
  const rate = 8000;
  const tone = (sec: number) => Float32Array.from({ length: sec * rate }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 220 * i) / rate));
  const silence = (sec: number) => new Float32Array(sec * rate).fill(0.0005);
  const join = (...parts: Float32Array[]) => {
    const out = new Float32Array(parts.reduce((s, p) => s + p.length, 0));
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  };

  it("measures speaking time and long pauses, ignoring leading/trailing silence", () => {
    const m = computeSpeechMetrics(join(silence(1), tone(3), silence(3), tone(2), silence(1), tone(1), silence(2)), rate)!;
    expect(m.duration_sec).toBe(13);
    expect(m.speaking_time_sec).toBeCloseTo(6, 0);
    expect(m.long_pause_count).toBe(1);
    expect(m.longest_pause_sec).toBeCloseTo(3, 0);
  });
  it("returns null for a silent recording", () => {
    expect(computeSpeechMetrics(silence(5), rate)).toBeNull();
  });
});
