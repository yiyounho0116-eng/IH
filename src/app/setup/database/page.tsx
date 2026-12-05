import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/layout/brand";

export default function DatabaseSetupPage() {
  return (
    <div className="bg-muted flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-xl space-y-6">
        <Brand />
        <Card>
          <CardHeader>
            <CardTitle>데이터베이스 설정을 마무리해 주세요</CardTitle>
            <CardDescription>Supabase에 앱이 쓰는 표(테이블)가 없거나, 앱이 표를 읽을 권한이 없습니다. 설정 SQL을 실행하면 해결됩니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ol className="list-decimal space-y-2 pl-5">
              <li>Supabase 대시보드 왼쪽 메뉴에서 <b>SQL Editor</b>를 엽니다.</li>
              <li>
                저장소의 <code className="bg-muted rounded px-1">supabase/migrations</code> 폴더에 있는 SQL 파일 내용을 <b>순서대로</b> 붙여넣고 <b>Run</b>을 누릅니다.
              </li>
              <li>
                아래에 &quot;Success&quot;가 나오면 끝입니다. 빨간 오류가 나오면 그 문구를 그대로 알려 주세요.
              </li>
            </ol>
            <Button asChild>
              <Link href="/">다시 확인하기</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
