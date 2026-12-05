"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
      <p className="text-lg font-semibold">화면을 불러오지 못했습니다</p>
      <p className="text-muted-foreground max-w-md text-sm">데이터베이스 연결이나 네트워크 상태를 확인한 뒤 다시 시도해 주세요.{error.digest ? ` (오류 코드 ${error.digest})` : ""}</p>
      <Button onClick={reset}>다시 시도</Button>
    </div>
  );
}
