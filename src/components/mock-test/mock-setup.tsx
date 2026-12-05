"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Play } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { MY_SURVEY_PRESET, SURVEY_TOPICS } from "@/features/questions/data";
import { MOCK_DIFFICULTY } from "@/features/mock-test/build";
import { apiFetch, ClientApiError } from "@/features/recording/upload";
import { cn } from "@/lib/utils";
import { useSpeechSupport } from "@/hooks/use-speech-support";

export function MockSetup({ defaultTopics, defaultDifficulty, aiAvailable }: { defaultTopics: string[]; defaultDifficulty: number; aiAvailable: boolean }) {
  const router = useRouter();
  const [topics, setTopics] = useState<string[]>(defaultTopics.length >= 2 ? defaultTopics : []);
  const [difficulty, setDifficulty] = useState(defaultDifficulty);
  const [busy, setBusy] = useState(false);
  const speechSupported = useSpeechSupport();

  const start = async () => {
    setBusy(true);
    try {
      const res = await apiFetch<{ id: string }>("/api/mock-tests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ difficulty, surveyTopics: topics }),
      });
      router.push(`/mock-test/${res.id}`);
    } catch (e) {
      toast.error(e instanceof ClientApiError ? e.body.message : "모의고사를 만들지 못했습니다.");
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>새 모의고사</CardTitle>
        <CardDescription>15문항 · 자기소개 → 서베이 주제 → 돌발 주제 → 롤플레이 → 고난도 순서의 연습용 구성</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">서베이 주제 (2개 이상)</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SURVEY_TOPICS.map((t) => (
              <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
                <Checkbox checked={topics.includes(t.id)} onCheckedChange={(c) => setTopics((prev) => (c ? [...prev, t.id] : prev.filter((x) => x !== t.id)))} />
                {t.label}
              </label>
            ))}
          </div>
          <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setTopics([...MY_SURVEY_PRESET])}>
            내 서베이 12개 선택 (백수 전략)
          </Button>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">시험 난이도</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {MOCK_DIFFICULTY.map((d) => (
              <button
                key={d.level}
                type="button"
                onClick={() => setDifficulty(d.level)}
                aria-pressed={difficulty === d.level}
                className={cn("rounded-md border px-3 py-2 text-left text-sm", difficulty === d.level ? "border-primary bg-accent text-accent-foreground" : "hover:bg-muted")}
              >
                <span className="font-medium">{d.label}</span>
                <span className="text-muted-foreground block text-xs">{d.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
          <li>시험 중에는 AI 피드백, 문법 교정, 번역, 답변 예시가 표시되지 않습니다.</li>
          <li>질문 음성은 문항당 2번까지 들을 수 있습니다.</li>
          <li>모든 문항을 마치고 제출하면 종합 리포트가 만들어집니다.</li>
        </ul>
      </CardContent>
      <CardFooter className="flex-col items-start gap-2">
        <Button size="lg" onClick={start} disabled={busy || topics.length < 2 || !speechSupported}>
          {busy ? <Loader2 className="animate-spin" /> : <Play />} 실전 모드 시작
        </Button>
        {!speechSupported && <p className="text-warning text-xs">이 브라우저는 무료 음성 인식을 지원하지 않습니다. 실전 모드는 Chrome이나 Edge에서 응시해 주세요.</p>}
        {!aiAvailable && <p className="text-warning text-xs">서버에 Gemini API 키가 없어 답변 저장까지만 되고, 제출 시 평가는 할 수 없습니다.</p>}
      </CardFooter>
    </Card>
  );
}
