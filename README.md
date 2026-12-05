# OPIc IH Master

OPIc IH 목표 개인용 영어 말하기 트레이닝 웹 앱.
질문 듣기 → 녹음 → OpenAI 음성 인식 → 구조화된 JSON 평가 → Supabase 저장 → 취약점 분석.

> 점수는 학습용 AI 추정치이며 공식 OPIc 등급이 아닙니다. 질문은 OPIc 유형을 참고한 자체 제작 문항입니다.

## 스택
Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · shadcn/ui 방식 컴포넌트 · Supabase (Auth, Postgres, Storage) · OpenAI (`gpt-transcribe`, Responses API Structured Outputs) · Recharts · Vitest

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
| `OPENAI_API_KEY` | **서버 전용** | 음성 인식·평가. 없으면 녹음 저장까지만 동작 |
| `OPENAI_TRANSCRIBE_MODEL` | 서버 전용, 선택 | 기본 `gpt-transcribe` |
| `OPENAI_EVAL_MODEL` | 서버 전용, 선택 | 기본 `gpt-6.2-astra` |

## 배포 (Vercel)
1. 이 저장소를 Vercel에 Import
2. 위 환경변수 입력 (OpenAI 키에 `NEXT_PUBLIC_` 금지)
3. Supabase 대시보드 Authentication > URL Configuration에 배포 URL 추가
4. 모의고사 제출 API는 최대 300초 실행 (`maxDuration = 300`)

## 테스트
```bash
npm run typecheck && npm run lint && npm test        # 단위 테스트
node tests/e2e/mock-openai.mjs &                     # 테스트용 OpenAI 대역 서버
OPENAI_API_KEY=test-key OPENAI_BASE_URL=http://127.0.0.1:4010/v1 npm start &
node tests/e2e/browser-flow.cjs                      # 브라우저 E2E (Chrome 가짜 마이크)
```
`tests/e2e/mock-openai.mjs`는 키 없이 파이프라인을 검증하기 위한 테스트 전용 대역이며 앱 코드는 이를 참조하지 않습니다.

## 구조
```
src/app/(app)/        Home, practice, mock-test, feedback, progress, settings
src/app/api/          stt, answers/[id]/{transcribe,evaluate,audio}, mock-tests, export, data
src/features/         questions, recording, evaluation, analytics, mock-test, data(server)
src/components/       ui, layout, recorder, feedback, progress, mock-test, settings
supabase/migrations/  스키마, RLS, Storage 정책
tests/                unit (vitest), e2e (playwright)
```
