import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-lg font-semibold">페이지를 찾을 수 없습니다</p>
      <Button asChild variant="outline"><Link href="/">홈으로</Link></Button>
    </div>
  );
}
