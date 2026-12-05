"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch, ClientApiError } from "@/features/recording/upload";
import type { Personalized } from "@/features/learning/personalize-schema";
import { BlankQuiz } from "./blank-quiz";
import { ListenButtons, SaveSentenceButton, SentenceCard } from "./sentence-card";
import { SpeakCheck } from "./speak-check";

type Recent = { id: string; experience: string; templateId: string | null; result: Personalized; createdAt: string };

export function Personalizer({ templates, aiAvailable, recent }: { templates: { id: string; title: string }[]; aiAvailable: boolean; recent: Recent[] }) {
  const [experience, setExperience] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<{ experience: string; result: Personalized } | null>(null);
  const [history, setHistory] = useState(recent);

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ id: string; result: Personalized }>("/api/learning/personalize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ experience, templateId: templateId || undefined }),
      });
      setCurrent({ experience, result: res.result });
      setHistory((h) => [{ id: res.id, experience, templateId: templateId || null, result: res.result, createdAt: new Date().toISOString() }, ...h].slice(0, 5));
    } catch (e) {
      setError(e instanceof ClientApiError ? e.body.message : "문장을 만들지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>내 경험 적기</CardTitle>
            <CardDescription>한국어로 편하게 적어 주세요. AI는 적은 내용만 사용하고, 없는 이야기는 지어내지 않습니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-1.5">
              <Label htmlFor="tpl">답변 유형 (선택)</Label>
              <select id="tpl" value={templateId} onChange={(e) => setTemplateId(e.target.value)} className="border-input bg-background h-9 rounded-md border px-3 text-sm">
                <option value="">선택 안 함</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="exp">내 경험 (600자 이내)</Label>
              <Textarea
                id="exp"
                rows={8}
                maxLength={600}
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="예) 주말마다 집 근처 한강 공원에 가서 자전거를 타요. 지난달에는 친구랑 같이 갔는데 갑자기 비가 와서 편의점에서 비를 피했어요."
              />
              <p className="text-muted-foreground text-right text-xs">{experience.length}/600</p>
            </div>
            {!aiAvailable && (
              <Alert variant="warning">
                <AlertDescription>서버에 Gemini API 키가 설정되지 않아 문장 만들기를 사용할 수 없습니다.</AlertDescription>
              </Alert>
            )}
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button onClick={generate} disabled={busy || !aiAvailable || experience.trim().length < 5}>
              {busy ? <Loader2 className="animate-spin" /> : <Sparkles />} {busy ? "만드는 중..." : "영어 문장 만들기"}
            </Button>
          </CardContent>
        </Card>
        {history.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>최근에 만든 문장</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-1">
                {history.map((h) => (
                  <li key={h.id}>
                    <button type="button" className="hover:bg-muted w-full truncate rounded px-2 py-1.5 text-left text-sm" onClick={() => setCurrent({ experience: h.experience, result: h.result })}>
                      {h.experience}
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="space-y-4 xl:col-span-2">
        {current ? <Result experience={current.experience} result={current.result} /> : (
          <p className="text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm">왼쪽에 경험을 적고 &quot;영어 문장 만들기&quot;를 누르면 결과가 여기에 표시됩니다.</p>
        )}
      </div>
    </div>
  );
}

function Result({ experience, result }: { experience: string; result: Personalized }) {
  const source = "내 경험 문장";
  if (result.sentences.length === 0) {
    return (
      <Alert variant="warning">
        <AlertTitle>문장을 만들지 못했어요</AlertTitle>
        <AlertDescription>{result.missing_info.join(" ") || "경험을 조금 더 구체적으로 적어 주세요."}</AlertDescription>
      </Alert>
    );
  }
  const full = result.sentences.map((s) => s.en).join(" ");
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>내 이야기로 만든 영어 문장</CardTitle>
          <CardDescription className="line-clamp-2">입력: {experience}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {result.facts_used.length > 0 && (
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="text-muted-foreground">사용한 내 이야기:</span>
              {result.facts_used.map((f) => (
                <Badge key={f} variant="secondary">
                  {f}
                </Badge>
              ))}
            </div>
          )}
          {result.missing_info.length > 0 && (
            <Alert variant="info">
              <AlertDescription>
                [ ] 칸은 적지 않은 정보라 비워 뒀어요. 직접 채워 말해 보세요: {result.missing_info.join(", ")}
              </AlertDescription>
            </Alert>
          )}
          {result.sentences.map((s) => (
            <SentenceCard key={s.en} sentence={{ en: s.en, ko: s.ko, words: s.words, note: s.grammar }} source={source} />
          ))}
          <div className="bg-muted rounded-lg p-4">
            <p className="mb-1 text-sm font-semibold">전체 이어서 듣기</p>
            <p className="text-sm leading-relaxed" lang="en">
              {full}
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              <ListenButtons text={full} />
              <SaveSentenceButton sentence={{ en: full, ko: result.sentences.map((s) => s.ko).join(" ") }} source={`${source} · 전체`} />
            </div>
          </div>
        </CardContent>
      </Card>

      {result.natural_expressions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>더 자연스러운 표현</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {result.natural_expressions.map((n, i) => (
              <div key={i} className="rounded-lg border p-3 text-sm">
                <p className="text-muted-foreground" lang="en">
                  {n.basic}
                </p>
                <p className="font-medium" lang="en">
                  → {n.natural}
                </p>
                <p className="text-muted-foreground mt-1">{n.explanation}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {result.comparisons.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>초보자 문장 vs IH 목표 문장</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {result.comparisons.map((c, i) => (
              <div key={i} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2">
                <div>
                  <Badge variant="secondary">초보자</Badge>
                  <p className="mt-1" lang="en">
                    {c.beginner}
                  </p>
                </div>
                <div>
                  <Badge variant="accent">IH 목표</Badge>
                  <p className="mt-1 font-medium" lang="en">
                    {c.ih}
                  </p>
                  <p className="text-muted-foreground text-sm">{c.ko}</p>
                </div>
                <p className="text-muted-foreground text-sm sm:col-span-2">{c.point}</p>
                <div className="sm:col-span-2">
                  <SpeakCheck sentence={{ en: c.ih, ko: c.ko }} mode="read" source={`${source} · IH`} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {result.blanks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>빈칸 채우기</CardTitle>
            <CardDescription>내 문장으로 만든 문제입니다. 다 맞히면 소리 내어 읽어 보세요.</CardDescription>
          </CardHeader>
          <CardContent>
            <BlankQuiz key={result.blanks.map((b) => b.sentence).join("|")} items={result.blanks} />
          </CardContent>
        </Card>
      )}
    </>
  );
}
