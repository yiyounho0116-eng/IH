import "server-only";

/** Server-only secrets. Importing this from a Client Component fails the build. */
export const serverEnv = {
  get geminiApiKey() {
    return process.env.GEMINI_API_KEY ?? "";
  },
  get evalModel() {
    return process.env.GEMINI_EVAL_MODEL || "gemini-3.8-flash";
  },
  /** Test-only override (local stand-in server). Leave unset in production. */
  get geminiBaseUrl() {
    return process.env.GEMINI_BASE_URL || undefined;
  },
};

export function isAIConfigured(): boolean {
  return Boolean(serverEnv.geminiApiKey);
}
