"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { MY_SURVEY_PRESET, SURVEY_TOPICS } from "@/features/questions/data";
import { MOCK_DIFFICULTY } from "@/features/mock-test/build";
import { updateSettings, type SettingsState } from "@/app/(app)/settings/actions";

const GRADES = ["IM1", "IM2", "IM3", "IH", "AL"] as const;

export type ProfileValues = {
  target_grade: string;
  exam_date: string | null;
  daily_goal_minutes: number;
  self_assessment_level: number;
  survey_topics: string[];
};

export function SettingsForm({ profile }: { profile: ProfileValues }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateSettings, {});
  const [topics, setTopics] = useState<string[]>(profile.survey_topics);
  useEffect(() => {
    if (state.ok) toast.success("설정을 저장했습니다.");
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={action}>
      <Card>
        <CardHeader>
          <CardTitle>학습 설정</CardTitle>
          <CardDescription>Home의 D-Day, 추천 질문, 모의고사 기본값에 사용됩니다.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">목표 등급</legend>
            <div className="flex flex-wrap gap-2">
              {GRADES.map((g) => (
                <label key={g} className="has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground cursor-pointer rounded-md border px-4 py-2 text-sm">
                  <input type="radio" name="target_grade" value={g} defaultChecked={profile.target_grade === g} className="sr-only" />
                  {g}
                </label>
              ))}
            </div>
            <p className="text-muted-foreground text-xs">목표 설정용이며, 앱은 공식 등급을 예측하거나 보장하지 않습니다.</p>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="exam_date">시험 예정일</Label>
              <Input id="exam_date" name="exam_date" type="date" defaultValue={profile.exam_date ?? ""} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="daily_goal_minutes">하루 학습 목표 시간 (분)</Label>
              <Input id="daily_goal_minutes" name="daily_goal_minutes" type="number" min={5} max={240} defaultValue={profile.daily_goal_minutes} required />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="self_assessment_level">모의고사 기본 난이도</Label>
            <select id="self_assessment_level" name="self_assessment_level" defaultValue={profile.self_assessment_level} className="border-input bg-background h-9 rounded-md border px-3 text-sm">
              {MOCK_DIFFICULTY.map((d) => (
                <option key={d.level} value={d.level}>
                  {d.label} · {d.hint}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">서베이 주제</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SURVEY_TOPICS.map((t) => (
                <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
                  <Checkbox
                    name="survey_topics"
                    value={t.id}
                    checked={topics.includes(t.id)}
                    onCheckedChange={(c) => setTopics((prev) => (c ? [...prev, t.id] : prev.filter((x) => x !== t.id)))}
                  />
                  {t.label}
                </label>
              ))}
            </div>
            <div>
              <Button type="button" variant="outline" size="sm" onClick={() => setTopics([...MY_SURVEY_PRESET])}>
                내 서베이 12개 선택 (백수 전략)
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">모의고사는 2개 이상 선택된 주제로 질문 세트를 만듭니다.</p>
          </fieldset>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={pending}>{pending ? "저장 중..." : "저장"}</Button>
        </CardFooter>
      </Card>
    </form>
  );
}
