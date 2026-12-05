"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { apiFetch, ClientApiError } from "@/features/recording/upload";

export function DataManagement({ counts }: { counts: { answers: number; evaluations: number; mockTests: number } }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await apiFetch("/api/data", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ confirm }) });
      toast.success("학습 기록을 모두 삭제했습니다.");
      setOpen(false);
      setConfirm("");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof ClientApiError ? e.body.message : "삭제하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>데이터 관리</CardTitle>
        <CardDescription>
          저장된 기록: 답변 {counts.answers}개 · 평가 {counts.evaluations}개 · 모의고사 {counts.mockTests}회
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <a href="/api/export" download>
            <Download /> 내 데이터 내보내기 (JSON)
          </a>
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="text-destructive" disabled={counts.answers + counts.mockTests === 0}>
              <Trash2 /> 학습 기록 전체 삭제
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>학습 기록을 모두 삭제할까요?</DialogTitle>
              <DialogDescription>답변, 녹음 파일, 평가, 모의고사, 사전 학습 기록이 영구 삭제됩니다. 설정은 유지됩니다. 계속하려면 DELETE를 입력하세요.</DialogDescription>
            </DialogHeader>
            <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="DELETE" aria-label="확인 문구" />
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">취소</Button>
              </DialogClose>
              <Button variant="destructive" disabled={confirm !== "DELETE" || busy} onClick={remove}>
                {busy ? "삭제 중..." : "영구 삭제"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
