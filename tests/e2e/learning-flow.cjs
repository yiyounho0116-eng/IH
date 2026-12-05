const { chromium } = require("playwright");
const path = require("path");
const BASE = "http://localhost:3000";
const SHOTS = "./test-results";
const consoleErrors = [];
const results = [];
const step = async (name, fn) => {
  try { await fn(); results.push(["PASS", name]); console.log("PASS", name); }
  catch (e) { results.push(["FAIL", name]); console.log("FAIL", name, e.message.split("\n").slice(0, 3).join(" | ")); }
};

(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=/tmp/fake-voice.wav", "--autoplay-policy=no-user-gesture-required"],
  });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, permissions: ["microphone"] });
  await ctx.addInitScript({ path: path.join(__dirname, "fake-speech.js") });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(`${page.url()} :: ${m.text()}`); });
  page.on("pageerror", (e) => consoleErrors.push(`${page.url()} :: pageerror ${e.message}`));
  page.setDefaultTimeout(20000);

  await step("signup", async () => {
    await page.goto(BASE + "/login");
    await page.getByRole("button", { name: "처음이신가요? 계정 만들기" }).click();
    await page.fill("#email", `learn${Date.now()}@example.com`);
    await page.fill("#password", "password1234");
    await page.getByRole("button", { name: "계정 만들기" }).click();
    await page.waitForURL(/\/settings/);
  });

  await step("learning menu and empty progress", async () => {
    await page.getByRole("link", { name: /Learning/ }).first().click();
    await page.waitForURL(/\/learning$/);
    await page.getByText("0 / 5단원").waitFor();
    await page.getByText("0 / 8유형").waitFor();
    await page.getByText("0 / 40개").waitFor();
    await page.screenshot({ path: `${SHOTS}/L1-learning-home.png`, fullPage: true });
  });

  await step("unit steps 1-6: concept, examples, structure, read aloud, blanks, recall", async () => {
    await page.getByRole("link", { name: /1\. 기본 문장 구조/ }).click();
    await page.waitForURL(/\/learning\/basic-structure/);
    await page.getByText("영어는 순서가 아주 중요한 언어입니다").waitFor();
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByText("I drink coffee every morning.").first().waitFor();
    await page.screenshot({ path: `${SHOTS}/L2-examples.png`, fullPage: true });
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByText("누가 (주어)").first().waitFor();
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByRole("button", { name: "말하기", exact: true }).first().click();
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: "말하기 끝" }).click();
    await page.getByText(/인식된 말:/).waitFor();
    await page.getByText(/%가 인식됐어요/).waitFor();
    await page.screenshot({ path: `${SHOTS}/L3-read-aloud.png`, fullPage: true });
    await page.getByRole("button", { name: "다음" }).click();
    const answers = ["live", "IS", "are", "drink"];
    for (let i = 0; i < 4; i++) await page.getByLabel(`${i + 1}번 빈칸`).fill(answers[i]);
    await page.getByRole("button", { name: "채점하기" }).click();
    await page.getByText("4문제 중 4개 정답 · 모두 맞혔어요").waitFor();
    await page.getByLabel("1번 빈칸").fill("lives");
    await page.getByRole("button", { name: "채점하기" }).click();
    await page.getByText("4문제 중 3개 정답").waitFor();
    await page.screenshot({ path: `${SHOTS}/L4-blanks.png`, fullPage: true });
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByText("저는 가족과 함께 살아요.").waitFor();
    if (await page.getByText("I live with my family.").count()) throw new Error("answer shown before speaking");
    await page.getByRole("button", { name: "정답 보기" }).first().click();
    await page.getByText("I live with my family.").waitFor();
  });

  await step("save a review sentence", async () => {
    await page.getByRole("button", { name: "다시 볼 문장" }).first().click();
    await page.getByText("다시 볼 문장에 저장했습니다.").waitFor();
  });

  await step("unit step 7-8: builder, record, AI feedback, complete", async () => {
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByLabel("사는 곳").fill("Suwon");
    await page.getByText(/in Suwon\./).first().waitFor();
    await page.getByText("[집의 느낌]").first().waitFor();
    await page.getByRole("button", { name: "녹음 시작" }).click();
    await page.waitForTimeout(4000);
    await page.getByRole("button", { name: "녹음 중지" }).click();
    await page.getByRole("button", { name: "제출하기" }).click();
    await page.getByLabel("인식된 답변").waitFor();
    await page.screenshot({ path: `${SHOTS}/L5-record.png`, fullPage: true });
    await page.getByRole("button", { name: "이 답변으로 AI 평가 받기" }).click();
    await page.getByText("전체 평가 점수").waitFor({ timeout: 60000 });
    if (!page.url().includes("/learning/basic-structure")) throw new Error("left the lesson: " + page.url());
    await page.getByText("다음 연습 미션").waitFor();
    await page.screenshot({ path: `${SHOTS}/L6-feedback.png`, fullPage: true });
    await page.getByRole("button", { name: "단원 완료" }).click();
    await page.getByText("단원을 완료했어요.").waitFor();
  });

  await step("template lesson shows intent, order, beginner vs IH", async () => {
    await page.goto(BASE + "/learning/tpl-past");
    await page.getByText("질문의 의도").waitFor();
    await page.getByText("답변 구성 순서").waitFor();
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByText("핵심 단어 및 표현").waitFor();
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByText("초보자용 예시 답변").waitFor();
    await page.getByText("IH 목표 확장 예시").waitFor();
    await page.screenshot({ path: `${SHOTS}/L7-template.png`, fullPage: true });
  });

  await step("expression bank: memorise and mark for review", async () => {
    await page.goto(BASE + "/learning/expressions");
    await page.getByText("Well, let me think.", { exact: true }).waitFor();
    await page.getByRole("button", { name: "외웠어요" }).first().click();
    await page.getByText("외움", { exact: true }).waitFor();
    await page.getByRole("button", { name: "다시 보기" }).nth(1).click();
    await page.getByRole("button", { name: "발음 연습" }).first().click();
    await page.getByRole("button", { name: "말하기", exact: true }).click();
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: "말하기 끝" }).click();
    await page.getByText(/%가 인식됐어요/).waitFor();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${SHOTS}/L8-expressions.png`, fullPage: true });
    await page.getByRole("tab", { name: /다시 볼 표현/ }).click();
    await page.getByText("I'd like to tell you about ~", { exact: true }).waitFor();
  });

  await step("personalized sentences from my Korean text", async () => {
    await page.goto(BASE + "/learning/personalize");
    await page.getByLabel("답변 유형 (선택)").selectOption("tpl-routine");
    await page.getByLabel(/내 경험/).fill("주말마다 집 근처 한강 공원에 가서 자전거를 타요. 지난달에는 친구랑 같이 갔는데 갑자기 비가 와서 편의점에서 비를 피했어요.");
    await page.getByRole("button", { name: "영어 문장 만들기" }).click();
    await page.getByText("I go to the Han River park every weekend.", { exact: true }).waitFor({ timeout: 60000 });
    await page.getByText("사용한 내 이야기:").waitFor();
    await page.getByText(/직접 채워 말해 보세요: 친구 이름/).waitFor();
    await page.getByText("초보자 문장 vs IH 목표 문장").waitFor();
    await page.getByLabel("1번 빈칸").fill("ride");
    await page.getByLabel("2번 빈칸").fill("went");
    await page.getByRole("button", { name: "채점하기" }).click();
    await page.getByText("2문제 중 2개 정답 · 모두 맞혔어요").waitFor();
    await page.screenshot({ path: `${SHOTS}/L9-personalize.png`, fullPage: true });
    await page.reload();
    await page.getByText("최근에 만든 문장").waitFor();
  });

  await step("practice flow: write (English + Korean) → IH script → learn → record", async () => {
    await page.goto(BASE + "/practice/session?q=cafe-d");
    await page.locator("p", { hasText: "Describe a cafe you like to go to." }).first().waitFor();
    await page.getByRole("button", { name: "1. 답변 작문" }).waitFor();
    await page.getByLabel("내 답변 (영어 + 한국어)").fill("I like 우리 집 근처 카페. It is small but 분위기가 조용해서 좋아요. I usually go there 주말 아침에 and read a book.");
    await page.getByText(/한국어 비율 약 \d+%/).waitFor();
    await page.getByRole("button", { name: "IH 영어로 바꾸기" }).click();
    await page.locator("section").getByText("It's small, but the atmosphere is really quiet, so I love it.", { exact: true }).waitFor({ timeout: 60000 });
    await page.getByText("내 스크립트에 저장됨").waitFor();
    await page.getByText(/예상 답변 시간: 약/).waitFor();
    await page.getByText("2. 핵심 수정 포인트").waitFor();
    await page.getByRole("cell", { name: "분위기가 조용해서 좋아요" }).waitFor();
    await page.getByText("3. 꼭 익혀둘 표현").waitFor();
    await page.getByText("Atmosphere", { exact: true }).first().waitFor();
    await page.getByText(/직접 채워서 말하세요: 카페 이름/).waitFor();
    await page.getByRole("button", { name: "따라 말하기" }).first().click();
    await page.screenshot({ path: `${SHOTS}/L11-practice-script.png`, fullPage: true });
    await page.getByRole("button", { name: /스크립트 익혔어요, 녹음하러 가기/ }).click();
    await page.getByText("내 스크립트 보기").click();
    await page.locator("details p", { hasText: "I usually go there on weekend mornings and read a book." }).waitFor();
    await page.getByRole("button", { name: "녹음 시작" }).waitFor();
    await page.screenshot({ path: `${SHOTS}/L12-practice-record.png`, fullPage: true });
    // A saved script reopens on the script step.
    await page.reload();
    await page.getByRole("button", { name: /스크립트 익혔어요, 녹음하러 가기/ }).waitFor();
    // A question without a script starts at writing, and recording can be reached directly.
    await page.goto(BASE + "/practice/session?q=beach-d");
    await page.getByLabel("내 답변 (영어 + 한국어)").waitFor();
    await page.getByRole("button", { name: "작문 없이 바로 녹음하기" }).click();
    await page.getByText("스크립트 없이 녹음해요.").waitFor();
  });

  await step("settings: one-click survey preset (12 topics) and mock test from it", async () => {
    await page.goto(BASE + "/settings");
    await page.getByRole("button", { name: "내 서베이 12개 선택 (백수 전략)" }).click();
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await page.getByText("설정을 저장했습니다.").waitFor();
    await page.reload();
    for (const t of ["캠핑하기", "해변 가기", "하이킹·트레킹", "운동을 전혀 하지 않음", "해외 여행"]) {
      const checked = await page.locator(`label:has-text("${t}") button[role=checkbox]`).getAttribute("aria-checked");
      if (checked !== "true") throw new Error(t + " not saved");
    }
    await page.screenshot({ path: `${SHOTS}/L12-survey.png`, fullPage: true });
  });

  await step("learning home reflects progress", async () => {
    await page.goto(BASE + "/learning");
    await page.getByText("1 / 5단원").waitFor();
    await page.getByText("1 / 40개").waitFor();
    await page.getByText("I live with my family.").waitFor();
    await page.getByText("이어서 학습하기").waitFor(); // tpl-past was opened
    await page.screenshot({ path: `${SHOTS}/L10-learning-progress.png`, fullPage: true });
  });

  await step("practice shows the template for the question type", async () => {
    await page.goto(BASE + "/practice/session?q=cafe-p");
    await page.getByText("템플릿 보며 답하기: 과거 경험").click();
    await page.getByText("Let me tell you about a time when [사건 요약].").waitFor();
    await page.goto(BASE + "/practice/past_experience");
    await page.getByRole("link", { name: /템플릿 배우기: 과거 경험/ }).waitFor();
  });

  await step("export includes learning items; delete clears them", async () => {
    const res = await page.request.get(BASE + "/api/export");
    const j = await res.json();
    if (!(j.learning_items?.length >= 4)) throw new Error("learning_items missing in export: " + j.learning_items?.length);
    const del = await page.request.delete(BASE + "/api/data", { data: { confirm: "DELETE" } });
    if (!del.ok()) throw new Error("delete failed " + del.status());
    await page.goto(BASE + "/learning");
    await page.getByText("0 / 5단원").waitFor();
  });

  await step("mobile: learning pages without horizontal overflow", async () => {
    const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, storageState: await ctx.storageState() });
    const mp = await m.newPage();
    mp.on("console", (x) => { if (x.type() === "error") consoleErrors.push(`[mobile] ${mp.url()} :: ${x.text()}`); });
    for (const [p, name] of [["/learning", "Lm-home"], ["/learning/tpl-place", "Lm-lesson"], ["/learning/expressions", "Lm-expr"], ["/learning/personalize", "Lm-personal"]]) {
      await mp.goto(BASE + p);
      await mp.waitForLoadState("networkidle");
      const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 1) throw new Error(`overflow ${overflow}px on ${p}`);
      await mp.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
    }
    await m.close();
  });

  console.log("\nCONSOLE ERRORS:", consoleErrors.length);
  consoleErrors.forEach((e) => console.log("  ", e));
  console.log("SUMMARY", results.filter((r) => r[0] === "PASS").length, "pass /", results.length);
  await browser.close();
})();
