import { afterEach, describe, expect, it, vi } from "vitest";
import { buildResponseSchema } from "@/features/evaluation/evaluate";
import { createLiveTranscriber } from "@/features/recording/speech-recognition";

describe("Gemini response schema", () => {
  const schema = buildResponseSchema() as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

  it("has no $schema key and no MAX_SAFE_INTEGER bounds", () => {
    const text = JSON.stringify(schema);
    expect(text).not.toContain("$schema");
    expect(text).not.toContain(String(Number.MAX_SAFE_INTEGER));
  });

  it("bounds each score by the rubric maximum", () => {
    const s = schema.properties.scores.properties;
    expect(s.fluency).toMatchObject({ type: "integer", minimum: 0, maximum: 20 });
    expect(s.vocabulary.maximum).toBe(15);
    expect(s.content_development.maximum).toBe(25);
  });

  it("requires every output key", () => {
    for (const k of ["scores", "strengths", "weaknesses", "grammar_corrections", "natural_expressions", "content_improvements", "improved_answer", "retry_missions", "confidence"]) {
      expect(schema.required).toContain(k);
    }
  });
});

type Handler = ((e: unknown) => void) | null;
class FakeRecognition {
  static instances: FakeRecognition[] = [];
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onresult: Handler = null;
  onerror: Handler = null;
  onend: (() => void) | null = null;
  constructor() {
    FakeRecognition.instances.push(this);
  }
  start() {}
  stop() {
    setTimeout(() => this.onend?.(), 0);
  }
  abort() {}
  say(text: string, isFinal: boolean) {
    this.onresult?.({ resultIndex: 0, results: { length: 1, 0: Object.assign([{ transcript: text }], { isFinal }) } });
  }
}

describe("live transcriber (Web Speech API)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    FakeRecognition.instances = [];
  });

  it("reports unsupported browsers", async () => {
    vi.stubGlobal("window", {});
    const t = createLiveTranscriber();
    expect(t.supported).toBe(false);
    expect(await t.finish()).toEqual({ transcript: "", issue: "unsupported" });
  });

  it("keeps text across Chrome's automatic restarts and includes the last interim words", async () => {
    vi.stubGlobal("window", { webkitSpeechRecognition: FakeRecognition });
    const t = createLiveTranscriber();
    t.start();
    const first = FakeRecognition.instances[0];
    expect(first.lang).toBe("en-US");
    first.say("I live in Seoul.", true);
    first.onend?.(); // pause -> browser ends the session -> must restart
    expect(FakeRecognition.instances).toHaveLength(2);
    FakeRecognition.instances[1].say("It have three rooms", false);
    const out = await t.finish();
    expect(out).toEqual({ transcript: "I live in Seoul. It have three rooms", issue: null });
  });

  it("flags permission errors and empty results", async () => {
    vi.stubGlobal("window", { webkitSpeechRecognition: FakeRecognition });
    const t = createLiveTranscriber();
    t.start();
    FakeRecognition.instances[0].onerror?.({ error: "not-allowed" });
    expect((await t.finish()).issue).toBe("permission");

    const t2 = createLiveTranscriber();
    t2.start();
    FakeRecognition.instances[1].onerror?.({ error: "no-speech" });
    expect(await t2.finish()).toEqual({ transcript: "", issue: "empty" });
  });
});
