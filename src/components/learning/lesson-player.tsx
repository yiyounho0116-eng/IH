"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PracticeSession } from "@/components/practice/practice-session";
import { ScoreOverview } from "@/components/feedback/score-overview";
import { fillPattern } from "@/features/learning/catalog";
import { saveProgress } from "@/features/learning/client";
import { LESSON_STEPS, type Lesson } from "@/features/learning/types";
import type { EvaluationResult } from "@/features/evaluation/schema";
import type { Question } from "@/features/questions/data";
import { cn } from "@/lib/utils";
import { BlankQuiz } from "./blank-quiz";
import { ListenButtons, SaveSentenceButton, SentenceCard } from "./sentence-card";
import { SpeakCheck } from "./speak-check";

/** One lesson, one step per screen: concept → examples → structure → read → blanks → speak → record → feedback. */
export function LessonPlayer({
  lesson,
  questions,
  initialStep,
  initiallyCompleted,
  aiAvailable,
}: {
  lesson: Lesson;
  questions: Question[];
  initialStep: number;
  initiallyCompleted: boolean;
  aiAvailable: boolean;
}) {
  const [step, setStep] = useState(Math.min(Math.max(initialStep, 0), LESSON_STEPS.length - 1));
  const [completed, setCompleted] = useState(initiallyCompleted);
  const [feedback, setFeedback] = useState<{ answerId: string; result: EvaluationResult } | null>(null);
  const source = lesson.title;

  // Remember where the learner stopped (1-based so 0 means "not started").
  useEffect(() => {
    saveProgress({ kind: lesson.kind, itemId: lesson.id, lastStep: step + 1 }).catch(() => {});
  }, [lesson.kind, lesson.id, step]);

  const go = (next: number) => {
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const complete = async () => {
    try {
      await saveProgress({ kind: lesson.kind, itemId: lesson.id, completed: true, lastStep: LESSON_STEPS.length });
      setCompleted(true);
      toast.success("단원을 완료했어요.");
    } catch {
      toast.error("저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }
  };

  return (
    <div className="space-y-4">
      <nav aria-label="학습 단계" className="-mx-1 overflow-x-auto pb-1">
        <ol className="flex min-w-max gap-1 px-1">
          {LESSON_STEPS.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs whitespace-nowrap",
                  i === step ? "border-primary bg-primary text-primary-foreground" : i < step ? "bg-accent text-accent-foreground border-transparent" : "hover:bg-muted",
                )}
              >
                {i + 1}. {s.label}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <StepBody lesson={lesson} step={step} source={source} questions={questions} aiAvailable={aiAvailable} feedback={feedback} onFeedback={(f) => { setFeedback(f); go(7); }} onGo={go} completed={completed} />

      <div className="flex items-center justify-between gap-2 border-t pt-4">
        <Button variant="outline" onClick={() => go(step - 1)} disabled={step === 0}>
          <ChevronLeft /> 이전
        </Button>
        <span className="text-muted-foreground text-sm">
          {step + 1} / {LESSON_STEPS.length}
        </span>
        {step < LESSON_STEPS.length - 1 ? (
          <Button onClick={() => go(step + 1)}>
            다음 <ChevronRight />
          </Button>
        ) : (
          <Button onClick={complete} disabled={completed}>
            <CheckCircle2 /> {completed ? "완료한 단원" : "단원 완료"}
          </Button>
        )}
      </div>
    </div>
  );
}

function StepBody({
  lesson,
  step,
  source,
  questions,
  aiAvailable,
  feedback,
  onFeedback,
  onGo,
  completed,
}: {
  lesson: Lesson;
  step: number;
  source: string;
  questions: Question[];
  aiAvailable: boolean;
  feedback: { answerId: string; result: EvaluationResult } | null;
  onFeedback: (f: { answerId: string; result: EvaluationResult }) => void;
  onGo: (step: number) => void;
  completed: boolean;
}) {
  const title = LESSON_STEPS[step].label;
  switch (LESSON_STEPS[step].id) {
    case "concept":
      return (
        <StepCard title={title} description={lesson.summary}>
          <p className="leading-relaxed">{lesson.concept.intro}</p>
          {lesson.concept.intent && (
            <div className="bg-accent text-accent-foreground rounded-lg p-4">
              <p className="text-sm font-semibold">질문의 의도</p>
              <p className="mt-1 text-sm leading-relaxed">{lesson.concept.intent}</p>
            </div>
          )}
          {lesson.concept.order && (
            <div>
              <p className="mb-2 text-sm font-semibold">답변 구성 순서</p>
              <ol className="grid gap-2 sm:grid-cols-2">
                {lesson.concept.order.map((o) => (
                  <li key={o.step} className="rounded-lg border p-3 text-sm">
                    <span className="font-medium">{o.step}</span>
                    <span className="text-muted-foreground block">{o.desc}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
            {lesson.concept.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </StepCard>
      );
    case "examples":
      return (
        <StepCard title={lesson.kind === "template" ? "기본 영어 템플릿" : title} description={lesson.kind === "template" ? "[ ] 안에 내 이야기를 넣으면 답변이 됩니다. 문장마다 해석을 확인하세요." : "OPIc에서 바로 쓸 수 있는 예문입니다. 듣기 버튼으로 소리도 확인하세요."}>
          <div className="space-y-3">
            {lesson.examples.map((s) => (
              <SentenceCard key={s.en} sentence={s} source={source} />
            ))}
          </div>
          {lesson.keyExpressions && (
            <div>
              <p className="mb-2 text-sm font-semibold">핵심 단어 및 표현</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {lesson.keyExpressions.map((k) => (
                  <li key={k.en} className="rounded-lg border p-3">
                    <span className="font-medium" lang="en">
                      {k.en}
                    </span>
                    <span className="text-muted-foreground block text-sm">{k.ko}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </StepCard>
      );
    case "structure":
      return (
        <StepCard title={title} description="문장을 덩어리로 나눠 보면 어떤 순서로 말하는지 보입니다.">
          <div className="space-y-3">
            {lesson.structure.map((a) => (
              <div key={a.en} className="rounded-lg border p-4">
                <div className="flex flex-wrap gap-2">
                  {a.parts.map((p, i) => (
                    <div key={i} className="bg-muted rounded-md px-2.5 py-1.5">
                      <span className="block font-medium" lang="en">
                        {p.text}
                      </span>
                      <span className="text-muted-foreground block text-xs">{p.role}</span>
                    </div>
                  ))}
                </div>
                <p className="text-muted-foreground mt-2 text-sm">{a.ko}</p>
                {a.note && <p className="bg-accent text-accent-foreground mt-2 rounded px-2 py-1 text-xs">{a.note}</p>}
              </div>
            ))}
          </div>
          {lesson.beginnerAnswer && lesson.ihAnswer && (
            <div className="grid gap-4 lg:grid-cols-2">
              <AnswerColumn title="초보자용 예시 답변" badge="쉬움" sentences={lesson.beginnerAnswer} source={source} />
              <AnswerColumn title="IH 목표 확장 예시" badge="IH 목표" sentences={lesson.ihAnswer} source={source} highlight />
            </div>
          )}
        </StepCard>
      );
    case "read":
      return (
        <StepCard title={title} description="먼저 듣고, 똑같이 소리 내어 읽어 보세요. 말하기 버튼을 누르면 브라우저가 알아들은 단어를 보여 줍니다.">
          <div className="space-y-3">
            {lesson.readAloud.map((s) => (
              <SpeakCheck key={s.en} sentence={s} mode="read" source={source} />
            ))}
          </div>
        </StepCard>
      );
    case "blanks":
      return (
        <StepCard title={title} description="빈칸에 들어갈 영어를 입력하고 채점하세요. 대소문자는 신경 쓰지 않아도 됩니다.">
          <BlankQuiz items={lesson.blanks} />
        </StepCard>
      );
    case "speak":
      return (
        <StepCard title={title} description="한국어를 보고 영어로 말해 보세요. 말한 뒤 정답과 비교됩니다.">
          <div className="space-y-3">
            {lesson.speak.map((s) => (
              <SpeakCheck key={s.en} sentence={s} mode="recall" source={source} />
            ))}
          </div>
        </StepCard>
      );
    case "record":
      return <RecordStep lesson={lesson} source={source} questions={questions} aiAvailable={aiAvailable} onFeedback={onFeedback} />;
    case "feedback":
      return (
        <StepCard title={title} description="직접 녹음한 답변에 대한 AI 피드백입니다.">
          {feedback ? (
            <div className="space-y-4">
              <ScoreOverview result={feedback.result} />
              {feedback.result.grammar_corrections.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-semibold">고칠 문장</p>
                  <ul className="space-y-2">
                    {feedback.result.grammar_corrections.slice(0, 3).map((c, i) => (
                      <li key={i} className="rounded-lg border p-3 text-sm">
                        <span className="text-destructive line-through" lang="en">
                          {c.original}
                        </span>
                        <span className="block font-medium" lang="en">
                          {c.corrected}
                        </span>
                        <span className="text-muted-foreground block">{c.explanation}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {feedback.result.retry_missions.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-semibold">다음 연습 미션</p>
                  <ul className="list-disc space-y-1 pl-5 text-sm">
                    {feedback.result.retry_missions.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
              <Button asChild variant="outline">
                <Link href={`/feedback/${feedback.answerId}`}>전체 피드백 보기</Link>
              </Button>
            </div>
          ) : (
            <Alert variant="info">
              <AlertDescription className="space-y-2">
                <p>아직 이 단원에서 녹음한 답변이 없어요. 7단계에서 답변을 녹음하고 AI 평가를 받으면 여기에 결과가 나옵니다.</p>
                <Button size="sm" variant="outline" onClick={() => onGo(6)}>
                  녹음하러 가기
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {!completed && <p className="text-muted-foreground text-sm">내용을 충분히 익혔다면 아래 &quot;단원 완료&quot;를 눌러 진도에 기록하세요.</p>}
          {completed && (
            <p className="text-success flex items-center gap-1 text-sm">
              <CheckCircle2 className="size-4" /> 완료한 단원입니다. 언제든 다시 복습할 수 있어요.
            </p>
          )}
        </StepCard>
      );
  }
}

function StepCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function AnswerColumn({ title, badge, sentences, source, highlight }: { title: string; badge: string; sentences: Lesson["examples"]; source: string; highlight?: boolean }) {
  const full = sentences.map((s) => s.en).join(" ");
  return (
    <div className={cn("rounded-lg border p-4", highlight && "border-primary/40")}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="font-semibold">{title}</p>
        <Badge variant={highlight ? "accent" : "secondary"}>{badge}</Badge>
      </div>
      <ol className="space-y-2">
        {sentences.map((s) => (
          <li key={s.en}>
            <span className="block" lang="en">
              {s.en}
            </span>
            <span className="text-muted-foreground block text-sm">{s.ko}</span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-1">
        <ListenButtons text={full} />
        <SaveSentenceButton sentence={{ en: full, ko: sentences.map((s) => s.ko).join(" ") }} source={`${source} · ${title}`} />
      </div>
    </div>
  );
}

function RecordStep({
  lesson,
  source,
  questions,
  aiAvailable,
  onFeedback,
}: {
  lesson: Lesson;
  source: string;
  questions: Question[];
  aiAvailable: boolean;
  onFeedback: (f: { answerId: string; result: EvaluationResult }) => void;
}) {
  const builder = lesson.task.builder;
  const [values, setValues] = useState<Record<string, string>>({});
  const [qIndex, setQIndex] = useState(0);
  const draft = useMemo(() => (builder ? fillPattern(builder.pattern, builder.slots, values) : ""), [builder, values]);
  const question = questions[qIndex];

  return (
    <div className="space-y-4">
      <StepCard title="직접 답변 만들기" description={lesson.task.guide}>
        {builder && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {builder.slots.map((s) => (
                <div key={s.id} className="grid gap-1.5">
                  <Label htmlFor={`slot-${s.id}`}>{s.label}</Label>
                  <Input
                    id={`slot-${s.id}`}
                    value={values[s.id] ?? ""}
                    placeholder={s.placeholder}
                    onChange={(e) => setValues((v) => ({ ...v, [s.id]: e.target.value }))}
                    lang="en"
                    autoCapitalize="off"
                  />
                </div>
              ))}
            </div>
            <div className="bg-muted rounded-lg p-4">
              <p className="mb-1 text-sm font-semibold">내 답변 초안</p>
              <p className="leading-relaxed" lang="en">
                {draft}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                <ListenButtons text={draft} />
                <SaveSentenceButton sentence={{ en: draft, ko: "내가 만든 답변 초안" }} source={`${source} · 내 답변`} />
              </div>
              <p className="text-muted-foreground mt-2 text-xs">칸은 영어로 채워 주세요. 예시(흐린 글씨)를 참고하되 내 실제 이야기를 넣어야 연습 효과가 큽니다.</p>
            </div>
          </>
        )}
      </StepCard>

      {questions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>실제 질문에 답하기</CardTitle>
            <CardDescription>초안을 보면서 말해도 괜찮아요. 익숙해지면 보지 않고 말해 보세요.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {questions.map((q, i) => (
                <Button key={q.id} size="sm" variant={i === qIndex ? "default" : "outline"} onClick={() => setQIndex(i)}>
                  질문 {i + 1}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
      {question && <PracticeSession key={question.id} question={question} retryOf={null} aiAvailable={aiAvailable} onEvaluated={(answerId, result) => onFeedback({ answerId, result })} />}
    </div>
  );
}
