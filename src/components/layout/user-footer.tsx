import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UserFooter({ email }: { email: string | null }) {
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="text-muted-foreground text-xs">로그인 계정</p>
        <p className="truncate text-sm">{email ?? "-"}</p>
      </div>
      <form action="/auth/signout" method="post">
        <Button type="submit" variant="ghost" size="icon" aria-label="로그아웃" title="로그아웃">
          <LogOut />
        </Button>
      </form>
    </div>
  );
}
