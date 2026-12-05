"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiFetch, ClientApiError } from "@/features/recording/upload";

export function ResubmitButton({ testId, label = "실패한 답변 다시 평가" }: { testId: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await apiFetch(`/api/mock-tests/${testId}/submit`, { method: "POST" }, 0);
          router.refresh();
        } catch (e) {
          toast.error(e instanceof ClientApiError ? e.body.message : "다시 평가하지 못했습니다.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="animate-spin" /> : <RefreshCw />} {busy ? "평가 중..." : label}
    </Button>
  );
}
