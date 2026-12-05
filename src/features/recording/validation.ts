/** Shared validation for recorded answers (client and server). */
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // below Vercel's 4.5 MB request body limit
export const MAX_RECORDING_SEC = 180;
export const MIN_RECORDING_SEC = 2;

export const ALLOWED_AUDIO_TYPES = [
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/x-m4a",
  "audio/aac",
] as const;

const EXT: Record<string, string> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
};

/** "audio/webm;codecs=opus" -> "audio/webm" */
export function baseMimeType(mime: string): string {
  return mime.split(";")[0].trim().toLowerCase();
}

export function extensionFor(mime: string): string {
  return EXT[baseMimeType(mime)] ?? "webm";
}

export type AudioValidation = { ok: true } | { ok: false; code: string; message: string };

export function validateAudio(input: { size: number; type: string; durationSec?: number | null }): AudioValidation {
  const base = baseMimeType(input.type || "");
  if (!(ALLOWED_AUDIO_TYPES as readonly string[]).includes(base)) {
    return { ok: false, code: "UNSUPPORTED_TYPE", message: `지원하지 않는 오디오 형식입니다 (${base || "알 수 없음"}).` };
  }
  if (input.size <= 0) return { ok: false, code: "EMPTY_FILE", message: "녹음 파일이 비어 있습니다." };
  if (input.size > MAX_AUDIO_BYTES) {
    return { ok: false, code: "FILE_TOO_LARGE", message: `파일이 너무 큽니다 (최대 ${MAX_AUDIO_BYTES / 1024 / 1024}MB).` };
  }
  if (input.durationSec != null) {
    if (input.durationSec < MIN_RECORDING_SEC) return { ok: false, code: "TOO_SHORT", message: `${MIN_RECORDING_SEC}초 이상 녹음해 주세요.` };
    if (input.durationSec > MAX_RECORDING_SEC + 2) return { ok: false, code: "TOO_LONG", message: `최대 ${MAX_RECORDING_SEC}초까지 녹음할 수 있습니다.` };
  }
  return { ok: true };
}
