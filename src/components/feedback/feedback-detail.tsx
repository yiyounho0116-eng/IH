import Link from "next/link";
import { Mic } from "lucide-react";
import type { EvaluationResult } from "@/features/evaluation/schema";
import { WEAKNESS_META } from "@/features/evaluation/weakness";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScoreOverview } from "./score-overview";
import { AudioPlayback } from "./audio-playback";

const SEVERITY = { low: "낮음", medium: "보통", high: "높음" } as const;

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="text-muted-foreground text-sm">{text}</p>;
}

export function FeedbackDetail({
  answerId,
  questionId,
  transcript,
  transcriptEdited,
  durationSec,
  result,
  canRetry,
}: {
  answerId: string;
  questionId: string;
  transcript: string;
  transcriptEdited: boolean;
  durationSec: number | null;
  result: EvaluationResult;
  canRetry: boolean;
}) {
  const tm = result.text_metrics;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <ScoreOverview result={result} />

        <Section title="답변 원문" description={transcriptEdited ? "음성 인식 결과를 사용자가 일부 수정했습니다." : "음성 인식 결과 그대로입니다."}>
          <div className="space-y-3">
            <p className="bg-muted rounded-md p-3 text-sm leading-relaxed whitespace-pre-wrap">{transcript}</p>
            <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <span>{tm.word_count}단어</span>
              <span>{tm.sentence_count}문장</span>
              {durationSec != null && <span>{Math.round(durationSec)}초</span>}
              {tm.words_per_minute != null && <span>분당 {tm.words_per_minute}단어</span>}
              <span>어휘 다양도 {Math.round(tm.unique_word_ratio * 100)}%</span>
              {!result.speech_metrics_used && <span>음성 분석 데이터 없음 (유창성은 텍스트 기준)</span>}
            </div>
            <AudioPlayback answerId={answerId} />
          </div>
        </Section>

        <Section title="문법 오류" description="원문 → 교정 문장">
          {result.grammar_corrections.length ? (
            <ul className="space-y-3">
              {result.grammar_corrections.map((g, i) => (
                <li key={i} className="space-y-1 rounded-md border p-3 text-sm">
                  <p className="text-muted-foreground line-through decoration-red-400">{g.original}</p>
                  <p className="font-medium">{g.corrected}</p>
                  <p className="text-muted-foreground text-xs">{g.explanation}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="눈에 띄는 문법 오류가 없습니다." />
          )}
        </Section>

        <Section title="자연스러운 표현" description="뜻은 통하지만 더 자연스럽게 바꿀 수 있는 표현">
          {result.natural_expressions.length ? (
            <ul className="space-y-3">
              {result.natural_expressions.map((n, i) => (
                <li key={i} className="space-y-1 rounded-md border p-3 text-sm">
                  <p className="text-muted-foreground">{n.original}</p>
                  <p className="text-primary font-medium">{n.natural}</p>
                  <p className="text-muted-foreground text-xs">{n.explanation}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="제안할 표현이 없습니다." />
          )}
        </Section>

        <Section title="개선 답변" description="내가 말한 경험과 의도를 유지하면서 자연스럽게 확장한 예시입니다.">
          <p className="rounded-md border-l-4 border-primary bg-accent/40 p-4 text-sm leading-relaxed whitespace-pre-wrap">{result.improved_answer}</p>
        </Section>
      </div>

      <div className="space-y-4">
        {canRetry && (
          <Card>
            <CardHeader>
              <CardTitle>다시 녹음하기</CardTitle>
              <CardDescription>같은 질문으로 재훈련하면 취약점이 개선되었는지 비교합니다.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {result.retry_missions.length > 0 && (
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {result.retry_missions.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ol>
              )}
              <Button asChild className="w-full">
                <Link href={`/practice/session?q=${questionId}&retryOf=${answerId}`}>
                  <Mic /> 다시 녹음하기
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

        <Section title="잘한 점">
          {result.strengths.length ? (
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {result.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          ) : (
            <Empty text="-" />
          )}
        </Section>

        <Section title="약점">
          {result.weaknesses.length ? (
            <ul className="space-y-3">
              {result.weaknesses.map((w, i) => (
                <li key={i} className="space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="warning">{WEAKNESS_META[w.tag]?.label ?? w.tag}</Badge>
                    <span className="text-muted-foreground text-xs">심각도 {SEVERITY[w.severity]}</span>
                  </div>
                  <p>{w.description}</p>
                  {w.evidence && <p className="text-muted-foreground text-xs italic">“{w.evidence}”</p>}
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="발견된 약점이 없습니다." />
          )}
        </Section>

        <Section title="세부 분석">
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="font-medium">질문 적절성 {result.relevance.on_topic ? <Badge variant="success">적절</Badge> : <Badge variant="destructive">벗어남</Badge>}</dt>
              <dd className="text-muted-foreground mt-1">{result.relevance.comment}</dd>
            </div>
            <div>
              <dt className="font-medium">시제 사용 (과거 오류 {result.tense_analysis.past_tense_errors} · 현재 오류 {result.tense_analysis.present_tense_errors})</dt>
              <dd className="text-muted-foreground mt-1">{result.tense_analysis.comment}</dd>
            </div>
            <div>
              <dt className="font-medium">어휘 다양성</dt>
              <dd className="text-muted-foreground mt-1">{result.lexical_analysis.diversity_comment}</dd>
              {result.lexical_analysis.repeated_expressions.length > 0 && (
                <dd className="mt-1 flex flex-wrap gap-1">
                  {result.lexical_analysis.repeated_expressions.map((r, i) => (
                    <Badge key={i} variant="outline">{r.expression} ×{r.count}</Badge>
                  ))}
                </dd>
              )}
            </div>
            <div>
              <dt className="font-medium">필러워드</dt>
              <dd className="text-muted-foreground mt-1">{result.filler_analysis.comment}</dd>
            </div>
            <div>
              <dt className="font-medium">논리적 흐름</dt>
              <dd className="text-muted-foreground mt-1">{result.flow_analysis}</dd>
            </div>
            <div>
              <dt className="font-medium">구체적 경험·묘사</dt>
              <dd className="text-muted-foreground mt-1">{result.detail_analysis}</dd>
            </div>
          </dl>
        </Section>

        <Section title="IH 기준 보완점">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {[...result.ih_gap, ...result.content_improvements].map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </Section>

        <p className="text-muted-foreground text-xs">평가 신뢰도 근거: {result.confidence.reason}</p>
      </div>
    </div>
  );
}
