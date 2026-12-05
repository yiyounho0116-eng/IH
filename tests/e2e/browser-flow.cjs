const { chromium } = require("playwright");
const BASE = "http://localhost:3000";
const SHOTS = "./test-results";
const email = `e2e+${Date.now()}@example.com`;
const consoleErrors = [];
const results = [];
const step = async (name, fn) => {
  try { await fn(); results.push(["PASS", name]); console.log("PASS", name); }
  catch (e) { results.push(["FAIL", name, e.message.split("\n")[0]]); console.log("FAIL", name, e.message.split("\n").slice(0,3).join(" | ")); }
};

(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=/tmp/fake-voice.wav", "--autoplay-policy=no-user-gesture-required"],
  });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, permissions: ["microphone"], acceptDownloads: true });
  await ctx.addInitScript({ path: require("path").join(__dirname, "fake-speech.js") });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(`${page.url()} :: ${m.text()}`); });
  page.on("pageerror", (e) => consoleErrors.push(`${page.url()} :: pageerror ${e.message}`));
  page.setDefaultTimeout(20000);

  await step("signup and land on settings", async () => {
    await page.goto(BASE + "/login");
    await page.screenshot({ path: `${SHOTS}/00-login.png` });
    await page.getByRole("button", { name: "처음이신가요? 계정 만들기" }).click();
    await page.fill("#email", email);
    await page.fill("#password", "password1234");
    await page.getByRole("button", { name: "계정 만들기" }).click();
    await page.waitForURL(/\/settings/);
  });

  await step("empty home shows empty states, no fake data", async () => {
    await page.goto(BASE + "/");
    await page.getByText("아직 학습 기록이 없어요").waitFor();
    await page.getByText("0%").first().waitFor();
    await page.screenshot({ path: `${SHOTS}/01-home-empty.png`, fullPage: true });
  });

  await step("empty progress shows empty state", async () => {
    await page.goto(BASE + "/progress");
    await page.getByText("아직 학습 기록이 없어요").waitFor();
  });

  await step("save settings", async () => {
    await page.goto(BASE + "/settings");
    await page.locator('label:has-text("IH")').first().click();
    await page.fill("#exam_date", "2027-01-16");
    await page.fill("#daily_goal_minutes", "30");
    for (const t of ["영화 보기", "카페 가기", "공원 가기"]) await page.locator(`label:has-text("${t}")`).click();
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await page.getByText("설정을 저장했습니다.").waitFor();
    await page.screenshot({ path: `${SHOTS}/02-settings.png`, fullPage: true });
    await page.goto(BASE + "/");
    await page.getByText(/D-\d+/).waitFor();
  });

  await step("practice type cards", async () => {
    await page.goto(BASE + "/practice");
    for (const l of ["Description", "Routine", "Past Experience", "Comparison", "Role-play", "Unexpected Questions"]) await page.getByText(l, { exact: true }).first().waitFor();
    await page.screenshot({ path: `${SHOTS}/03-practice.png`, fullPage: true });
    await page.getByRole("link", { name: "질문 보기" }).first().click();
    await page.waitForURL(/\/practice\/description/);
  });

  let answerId;
  await step("record, play back, submit, see transcript", async () => {
    await page.goto(BASE + "/practice/session?q=home-d");
    await page.getByRole("button", { name: "작문 없이 바로 녹음하기" }).click();
    await page.getByRole("button", { name: "녹음 시작" }).click();
    await page.getByText("녹음 중", { exact: true }).waitFor();
    await page.waitForTimeout(6000);
    await page.screenshot({ path: `${SHOTS}/04-recording.png` });
    await page.getByRole("button", { name: "녹음 중지" }).click();
    await page.locator("audio:visible").waitFor();
    await page.waitForTimeout(1500); const dur = await page.locator("audio:visible").evaluate((a) => a.duration);
    console.log("  playback duration", dur);
    await page.getByRole("link", { name: "기기에 저장" }).waitFor();
    await page.getByRole("button", { name: "다시 녹음" }).waitFor();
    await page.getByRole("button", { name: "제출하기" }).click();
    await page.getByLabel("인식된 답변").waitFor();
    const text = await page.getByLabel("인식된 답변").inputValue();
    if (!text.includes("apartment")) throw new Error("transcript missing");
    await page.screenshot({ path: `${SHOTS}/05-transcript.png`, fullPage: true });
  });

  await step("evaluate and open feedback", async () => {
    await page.getByRole("button", { name: "이 답변으로 AI 평가 받기" }).click();
    await page.waitForURL(/\/feedback\/[0-9a-f-]{36}/, { timeout: 60000 });
    answerId = page.url().split("/").pop();
    await page.getByText("전체 평가 점수").waitFor();
    for (const t of ["답변 원문", "문법 오류", "자연스러운 표현", "개선 답변", "다시 녹음하기"]) await page.getByText(t, { exact: true }).first().waitFor();
    await page.getByText("It has three rooms").first().waitFor();
    await page.screenshot({ path: `${SHOTS}/06-feedback.png`, fullPage: true });
  });

  await step("play stored recording via signed URL", async () => {
    await page.getByRole("button", { name: "내 녹음 듣기" }).click();
    await page.locator("audio:visible").waitFor();
    const src = await page.locator("audio:visible").getAttribute("src");
    if (!src.includes("/storage/v1/object/sign/recordings/")) throw new Error("not a signed url: " + src);
  });

  await step("retry (re-record) the same question", async () => {
    await page.getByRole("link", { name: "다시 녹음하기" }).click();
    await page.getByText("재훈련 모드").waitFor();
    await page.getByRole("button", { name: "녹음 시작" }).click();
    await page.waitForTimeout(5000);
    await page.getByRole("button", { name: "녹음 중지" }).click();
    await page.getByRole("button", { name: "제출하기" }).click();
    await page.getByLabel("인식된 답변").waitFor();
    await page.getByRole("button", { name: "이 답변으로 AI 평가 받기" }).click();
    await page.waitForURL((u) => /\/feedback\/[0-9a-f-]{36}/.test(u.pathname) && !u.pathname.endsWith(answerId), { timeout: 60000 });
    await page.getByText("재훈련").first().waitFor();
  });

  await step("feedback list", async () => {
    await page.goto(BASE + "/feedback");
    await page.getByText("재훈련").first().waitFor();
    await page.screenshot({ path: `${SHOTS}/07-feedback-list.png`, fullPage: true });
  });

  await step("progress dashboard from real records", async () => {
    await page.goto(BASE + "/progress");
    await page.getByText("최근 7일 평가 점수").waitFor();
    await page.getByText("재훈련 횟수").waitFor();
    await page.getByText("개선 · 현재 시제 오류").waitFor();
    await page.locator(".recharts-surface").first().waitFor();
    await page.screenshot({ path: `${SHOTS}/08-progress.png`, fullPage: true });
  });

  await step("home reflects weakness and recommendation", async () => {
    await page.goto(BASE + "/");
    await page.getByText("오늘의 추천 질문").waitFor();
    await page.getByText(/최근 취약점/).waitFor();
    await page.screenshot({ path: `${SHOTS}/09-home.png`, fullPage: true });
  });

  let testId;
  await step("mock test: start, record 3, skip, no feedback shown, submit", async () => {
    await page.goto(BASE + "/mock-test");
    await page.screenshot({ path: `${SHOTS}/10-mock-setup.png`, fullPage: true });
    await page.getByRole("button", { name: "실전 모드 시작" }).click();
    await page.waitForURL(/\/mock-test\/[0-9a-f-]{36}$/);
    testId = page.url().split("/").pop();
    await page.getByText("Question 1").waitFor();
    await page.screenshot({ path: `${SHOTS}/11-mock-run.png`, fullPage: true });
    for (let i = 0; i < 3; i++) {
      await page.getByRole("button", { name: "녹음 시작" }).click();
      await page.waitForTimeout(4000);
      await page.getByRole("button", { name: "녹음 중지" }).click();
      if (await page.locator("audio:visible").count()) throw new Error("playback shown in test mode");
      await page.getByRole("button", { name: "저장하고 다음 질문" }).click();
      await page.getByText(`Question ${i + 2}`).waitFor();
      const body = await page.locator("main").innerText();
      if (/apartment|It has|문법 오류|개선 답변/.test(body)) throw new Error("feedback/transcript leaked during test");
    }
    await page.getByRole("button", { name: "건너뛰기" }).click();
    await page.getByText("Question 5").waitFor();
    await page.getByRole("button", { name: "시험 종료 및 전체 제출" }).click();
    await page.getByRole("button", { name: "제출하고 리포트 받기" }).click();
    await page.waitForURL(/\/report$/, { timeout: 120000 });
    await page.getByText("모의고사 종합 리포트").waitFor();
    await page.getByText("질문별 평가 결과").waitFor();
    await page.screenshot({ path: `${SHOTS}/12-mock-report.png`, fullPage: true });
  });

  await step("export data", async () => {
    await page.goto(BASE + "/settings");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: /내 데이터 내보내기/ }).click()]);
    const p = await dl.path();
    const j = JSON.parse(require("fs").readFileSync(p, "utf8"));
    console.log("  export answers", j.answers.length, "evaluations", j.evaluations.length, "mock", j.mock_tests.length);
    if (j.answers.length < 5) throw new Error("export incomplete");
  });

  await step("mobile layout: sheet nav works", async () => {
    const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, storageState: await ctx.storageState() });
    const mp = await m.newPage();
    mp.on("console", (x) => { if (x.type() === "error") consoleErrors.push(`[mobile] ${mp.url()} :: ${x.text()}`); });
    for (const [path, name] of [["/", "m-home"], ["/practice", "m-practice"], ["/progress", "m-progress"], [`/feedback/${answerId}`, "m-feedback"], [`/mock-test/${testId}/report`, "m-report"], ["/settings", "m-settings"]]) {
      await mp.goto(BASE + path);
      await mp.waitForLoadState("networkidle");
      const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 1) throw new Error(`horizontal overflow ${overflow}px on ${path}`);
      await mp.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
    }
    await mp.goto(BASE + "/");
    await mp.getByRole("button", { name: "메뉴 열기" }).click();
    await mp.getByRole("link", { name: /Progress/ }).click();
    await mp.waitForURL(/\/progress/);
    await m.close();
  });

  await step("delete all data", async () => {
    await page.goto(BASE + "/settings");
    await page.getByRole("button", { name: /학습 기록 전체 삭제/ }).click();
    await page.getByLabel("확인 문구").fill("DELETE");
    await page.getByRole("button", { name: "영구 삭제" }).click();
    await page.getByText("학습 기록을 모두 삭제했습니다.").waitFor();
    await page.goto(BASE + "/progress");
    await page.getByText("아직 학습 기록이 없어요").waitFor();
  });

  await step("logout", async () => {
    await page.goto(BASE + "/");
    await page.getByRole("button", { name: "로그아웃" }).first().click();
    await page.waitForURL(/\/login/);
  });

  console.log("\nCONSOLE ERRORS:", consoleErrors.length);
  consoleErrors.forEach((e) => console.log("  ", e));
  console.log("SUMMARY", results.filter((r) => r[0] === "PASS").length, "pass /", results.length);
  await browser.close();
})();
