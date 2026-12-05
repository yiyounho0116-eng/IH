// Local stand-in for the Gemini API, used ONLY for automated tests when no real key is available.
// Implements models/{model}:generateContent and returns schema-valid JSON text.
import http from "node:http";
import fs from "node:fs";

const LOG = process.env.MOCK_LOG ?? "/tmp/mock-gemini.log";
const port = Number(process.env.MOCK_PORT ?? 4010);

function evaluationFor(prompt) {
  const transcript = (prompt.match(/"transcript": "([^"]*)"/) ?? [])[1] ?? "";
  const improved = transcript.includes("two-bedroom");
  const short = transcript.split(/\s+/).length < 40;
  return {
    scores: improved
      ? { fluency: 16, grammar: 17, vocabulary: 12, coherence: 16, content_development: 20 }
      : { fluency: 13, grammar: 11, vocabulary: 9, coherence: 13, content_development: 15 },
    score_rationale: { fluency: "텍스트 기준 평가", grammar: "시제·일치 오류 일부", vocabulary: "기본 어휘 위주", coherence: "순서가 자연스러움", content_development: "세부 묘사 보통" },
    relevance: { on_topic: true, comment: "질문에 맞게 집을 묘사했습니다." },
    tense_analysis: { expected_tense: "present", past_tense_errors: 0, present_tense_errors: improved ? 0 : 1, comment: improved ? "현재 시제를 정확히 사용했습니다." : "'It have'는 'It has'가 맞습니다." },
    lexical_analysis: { repeated_expressions: improved ? [] : [{ expression: "I like", count: 2 }], diversity_comment: "같은 표현이 반복됩니다." },
    filler_analysis: { fillers: improved ? [] : [{ word: "um", count: 1 }, { word: "uh", count: 1 }], comment: "필러가 2회 있습니다." },
    flow_analysis: "도입-세부-마무리 흐름이 있습니다.",
    detail_analysis: "방의 개수와 용도를 구체적으로 말했습니다.",
    strengths: ["질문에 맞는 답변", "좋아하는 방과 이유를 제시"],
    weaknesses: improved
      ? [{ tag: "vocab_repetition", severity: "low", evidence: "small", description: "형용사가 단조롭습니다." }]
      : [
          { tag: "present_tense", severity: "medium", evidence: "It have three rooms", description: "3인칭 단수 현재형 오류" },
          { tag: "lack_of_detail", severity: "medium", evidence: "the living room is big", description: "거실 묘사가 짧습니다." },
        ],
    grammar_corrections: improved ? [] : [{ original: "It have three rooms", corrected: "It has three rooms", explanation: "주어가 it이면 has" }],
    natural_expressions: [{ original: "it is very cozy", natural: "it feels really cozy", explanation: "느낌을 말할 때 feel이 자연스럽습니다." }],
    content_improvements: ["거실에서 하는 활동을 추가하세요."],
    ih_gap: ["문단 길이로 더 길게 말하기"],
    improved_answer: "I live in an apartment in Seoul. It has three rooms and a small kitchen. My favorite room is my bedroom because it feels really cozy, and I usually read books there before bed.",
    retry_missions: ["has/have 구분하기", "거실 묘사 2문장 추가"],
    confidence: { level: short ? "low" : "high", reason: "전사문이 명확합니다." },
  };
}

const server = http.createServer((req, res) => {
  const body = [];
  req.on("data", (c) => body.push(c));
  req.on("end", () => {
    const raw = Buffer.concat(body).toString("utf8");
    const key = req.headers["x-goog-api-key"] ?? "";
    fs.appendFileSync(LOG, `${new Date().toISOString()} ${req.method} ${req.url} bytes=${raw.length} key=${key ? "present" : "missing"}\n`);
    const m = req.url?.match(/\/models\/([^:/?]+):generateContent/);
    if (m) {
      const json = JSON.parse(raw);
      const prompt = json.contents?.[0]?.parts?.[0]?.text ?? "";
      const cfg = json.generationConfig ?? {};
      const schema = cfg.responseJsonSchema;
      fs.appendFileSync(LOG, `  model=${m[1]} mime=${cfg.responseMimeType} schema=${schema ? "yes" : "no"} fluencyMax=${schema?.properties?.scores?.properties?.fluency?.maximum} system=${json.systemInstruction ? "yes" : "no"}\n`);
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({
        candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(evaluationFor(prompt)) }] }, finishReason: "STOP", index: 0 }],
        usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 1, totalTokenCount: 2 },
        modelVersion: m[1],
      }));
    }
    res.writeHead(404);
    res.end("{}");
  });
});
server.listen(port, () => console.log("mock gemini on", port));
