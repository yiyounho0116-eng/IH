# OPIc IH Master

OPIc IH 목표 개인용 영어 말하기 트레이닝 웹 앱.
질문 듣기 → 녹음 + 브라우저 내장 음성 인식(무료) → Gemini 구조화 JSON 평가(무료 한도) → Supabase 저장 → 취약점 분석.
유료 API가 필요 없습니다.

> 점수는 학습용 AI 추정치이며 공식 OPIc 등급이 아닙니다. 질문은 OPIc 유형을 참고한 자체 제작 문항입니다.

## Learning Mode (사전 학습)
초보자용 학습 메뉴: Basic English 5단원, OPIc 템플릿 8유형, Expression Bank 40개, 내 경험으로 문장 만들기(Gemini).
단원은 개념 → 예문 → 구조 분석 → 따라 읽기 → 빈칸 → 한국어 보고 말하기 → 직접 녹음 → AI 피드백 8단계로 진행합니다.
학습 콘텐츠는 `src/features/learning/content/`의 자체 작성 고정 데이터이고, 진도는 `learning_items` 표에 저장됩니다.
클라우드 Supabase에는 `supabase/migrations/20261205100000_learning.sql`을 SQL Editor에서 한 번 실행하세요(여러 번 실행해도 안전).

## 스택
Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · shadcn/ui 방식 컴포넌트 · Supabase (Auth, Postgres, Storage) · Web Speech API (브라우저 음성 인식) · Google Gemini API (`@google/genai`, JSON Schema 구조화 출력) · Recharts · Vitest

## 로컬 실행
```bash
npm install
cp .env.example .env.local          # 값 채우기
npx supabase start                  # 로컬 Supabase (Docker 필요) — 또는 클라우드 프로젝트 사용
npx supabase db reset               # supabase/migrations 적용
npm run dev                         # http://localhost:3000
```
클라우드 Supabase를 쓸 때는 `npx supabase link --project-ref <ref>` 후 `npx supabase db push`로 마이그레이션을 적용합니다.

## 환경변수
| 이름 | 노출 | 설명 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 브라우저 허용 | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 브라우저 허용 | Publishable key (RLS로 보호) |
| `GEMINI_API_KEY` | **서버 전용** | AI 평가. Google AI Studio에서 무료 발급. 없으면 녹음·음성 인식까지만 동작 |
| `GEMINI_EVAL_MODEL` | 서버 전용, 선택 | 기본 `gemini-3.8-flash` |

음성 인식은 브라우저 기능이라 키가 없습니다. Chrome·Edge에서 자동으로 받아 적고, 지원하지 않는 브라우저에서는 연습 모드에서 답변을 직접 입력할 수 있습니다(실전 모드는 Chrome·Edge 필요).
Gemini 무료 한도에서는 입력 내용이 Google 서비스 개선에 쓰일 수 있습니다.

## 배포 (Vercel)
1. 이 저장소를 Vercel에 Import
2. 위 환경변수 입력 (Gemini 키에 `NEXT_PUBLIC_` 금지)
3. Supabase 대시보드 Authentication > URL Configuration에 배포 URL 추가
4. 모의고사 제출 API는 최대 300초 실행 (`maxDuration = 300`)

## 테스트
```bash
npm run typecheck && npm run lint && npm test        # 단위 테스트
node tests/e2e/mock-gemini.mjs &                     # 테스트용 Gemini 대역 서버
GEMINI_API_KEY=test-key GEMINI_BASE_URL=http://127.0.0.1:4010 npm start &
node tests/e2e/browser-flow.cjs                      # 브라우저 E2E (Chrome 가짜 마이크 + 가짜 음성 인식)
node tests/e2e/learning-flow.cjs                     # Learning Mode E2E
```
`tests/e2e/mock-gemini.mjs`와 `fake-speech.js`는 테스트 전용 대역이며 앱 코드는 이를 참조하지 않습니다.

## 구조
```
src/app/(app)/        Home, practice, mock-test, feedback, progress, settings
src/app/api/          stt, answers/[id]/{evaluate,audio}, mock-tests, export, data
src/features/         questions, recording, evaluation, analytics, mock-test, data(server)
src/components/       ui, layout, recorder, feedback, progress, mock-test, settings
supabase/migrations/  스키마, RLS, Storage 정책
tests/                unit (vitest), e2e (playwright)
```
