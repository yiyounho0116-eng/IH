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

function scriptResult() {
  return {
    outline: [
      { label: "Introduction", ko: "집 근처 좋아하는 카페 소개" },
      { label: "Atmosphere", ko: "작지만 조용한 분위기" },
      { label: "Routine", ko: "주말 아침에 책 읽기" },
      { label: "Conclusion", ko: "동네에서 제일 좋아하는 곳" },
    ],
    script: [
      { en: "I'd like to tell you about my favorite cafe near my house.", ko: "우리 집 근처에 있는 제가 제일 좋아하는 카페에 대해 말씀드릴게요.", part: 0 },
      { en: "It's small, but the atmosphere is really quiet, so I love it.", ko: "작지만 분위기가 정말 조용해서 정말 좋아요.", part: 1 },
      { en: "I usually go there on weekend mornings and read a book.", ko: "보통 주말 아침에 가서 책을 읽어요.", part: 2 },
      { en: "That's why it's my favorite place in my neighborhood.", ko: "그래서 거기가 우리 동네에서 제일 좋아하는 곳이에요.", part: 3 },
    ],
    korean_parts: [{ korean: "우리 집 근처 카페", english: "my favorite cafe near my house" }, { korean: "분위기가 조용해서 좋아요", english: "the atmosphere is really quiet, so I love it" }],
    corrections: [{ original: "It is small but", improved: "It's small, but", reason: "말할 때는 줄임말이 자연스러움" }],
    key_expressions: [{ en: "I'd like to tell you about ~", ko: "~에 대해 이야기해 볼게요" }, { en: "That's why ~", ko: "그래서 ~예요" }],
    kept_facts: ["집 근처 카페", "작다", "조용한 분위기", "주말 아침에 책 읽기"],
    missing_info: ["카페 이름"],
    tips: ["카페에서 주로 마시는 음료를 한 문장 더해 보세요."],
  };
}

function personalized() {
  return {
    sentences: [
      { en: "I go to the Han River park every weekend.", ko: "저는 주말마다 한강 공원에 가요.", words: [{ word: "every weekend", meaning: "주말마다" }], grammar: "습관이라 현재형 go를 써요." },
      { en: "I ride a bike there.", ko: "거기서 자전거를 타요.", words: [{ word: "ride a bike", meaning: "자전거를 타다" }], grammar: "ride + a bike" },
      { en: "Last month, I went there with my friend.", ko: "지난달에 친구와 함께 갔어요.", words: [{ word: "went", meaning: "갔다" }], grammar: "지난 일이라 과거형 went" },
      { en: "Suddenly, it started to rain, so we waited in a convenience store.", ko: "갑자기 비가 와서 편의점에서 기다렸어요.", words: [{ word: "suddenly", meaning: "갑자기" }], grammar: "so로 결과를 이어요." },
    ],
    natural_expressions: [{ basic: "We avoided the rain.", natural: "We waited out the rain.", explanation: "비가 그칠 때까지 기다렸다는 자연스러운 표현이에요." }],
    comparisons: [{ beginner: "It rained. We went to a store.", ih: "It suddenly started to rain, so we waited it out in a convenience store.", ko: "갑자기 비가 와서 편의점에서 비가 그칠 때까지 기다렸어요.", point: "so로 두 문장을 이었어요." }],
    blanks: [
      { sentence: "I ___ a bike there.", answer: "ride", ko: "거기서 자전거를 타요.", hint: "타다" },
      { sentence: "Last month, I ___ there with my friend.", answer: "went", ko: "지난달에 친구와 갔어요.", hint: "go의 과거" },
    ],
    facts_used: ["주말마다 한강 공원", "자전거", "지난달 친구와", "비가 와서 편의점"],
    missing_info: ["친구 이름"],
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
      const system = JSON.stringify(json.systemInstruction ?? "");
      if (system.includes("answers an OPIc question in writing")) {
        fs.appendFileSync(LOG, `  script model=${m[1]}\n`);
        res.writeHead(200, { "content-type": "application/json" });
        return res.end(JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(scriptResult()) }] }, finishReason: "STOP", index: 0 }] }));
      }
      if (system.includes("writes about their own experience in Korean")) {
        fs.appendFileSync(LOG, `  personalize model=${m[1]} schema=${json.generationConfig?.responseJsonSchema ? "yes" : "no"}\n`);
        res.writeHead(200, { "content-type": "application/json" });
        return res.end(JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(personalized()) }] }, finishReason: "STOP", index: 0 }] }));
      }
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
