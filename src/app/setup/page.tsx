import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Brand } from "@/components/layout/brand";

export default function SetupPage() {
  return (
    <div className="bg-muted flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-xl space-y-6">
        <Brand />
        <Card>
          <CardHeader>
            <CardTitle>환경 설정이 필요합니다</CardTitle>
            <CardDescription>Supabase 연결 정보가 없어 앱을 시작할 수 없습니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>프로젝트 루트의 <code className="bg-muted rounded px-1">.env.local</code> 파일에 아래 값을 넣고 개발 서버를 다시 시작하세요. 형식은 <code className="bg-muted rounded px-1">.env.example</code>에 있습니다.</p>
            <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs">{`NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
OPENAI_API_KEY=...   # 서버 전용`}</pre>
            <p className="text-muted-foreground">OpenAI 키에는 NEXT_PUBLIC_ 접두사를 붙이지 마세요. 브라우저에 노출됩니다.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
