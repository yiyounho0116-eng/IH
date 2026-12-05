import { SCORE_KEYS, SCORE_LABEL, SCORE_MAX, type EvaluationResult } from "@/features/evaluation/schema";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { scoreTone } from "./score-badge";
import { cn } from "@/lib/utils";

const CONFIDENCE_LABEL = { low: "낮음", medium: "보통", high: "높음" } as const;

export function ScoreOverview({ result }: { result: EvaluationResult }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>전체 평가 점수</CardTitle>
        <CardDescription>{result.disclaimer}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="flex flex-col items-center gap-1 sm:px-6">
          <div className={cn("text-5xl font-semibold tabular-nums", scoreTone(result.total_score))}>{result.total_score}</div>
          <div className="text-muted-foreground text-sm">/ 100</div>
          <Badge variant="outline" className="mt-2">평가 신뢰도 {CONFIDENCE_LABEL[result.confidence.level]}</Badge>
        </div>
        <div className="space-y-3">
          {SCORE_KEYS.map((key) => (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span>{SCORE_LABEL[key]}</span>
                <span className="tabular-nums">
                  <span className="font-semibold">{result.scores[key]}</span>
                  <span className="text-muted-foreground"> / {SCORE_MAX[key]}</span>
                </span>
              </div>
              <Progress value={(result.scores[key] / SCORE_MAX[key]) * 100} aria-label={SCORE_LABEL[key]} />
              <p className="text-muted-foreground text-xs">{result.score_rationale[key]}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
