import "server-only";

/** Server-only secrets. Importing this from a Client Component fails the build. */
export const serverEnv = {
  get openaiApiKey() {
    return process.env.OPENAI_API_KEY ?? "";
  },
  get transcribeModel() {
    return process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-transcribe";
  },
  get evalModel() {
    return process.env.OPENAI_EVAL_MODEL || "gpt-6.2-astra";
  },
};

export function isOpenAIConfigured(): boolean {
  return Boolean(serverEnv.openaiApiKey);
}
