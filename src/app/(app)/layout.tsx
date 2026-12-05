import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { Brand } from "@/components/layout/brand";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserFooter } from "@/components/layout/user-footer";

async function CurrentUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = (data?.claims?.email as string | undefined) ?? null;
  return <UserFooter email={email} />;
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  const footer = (
    <Suspense fallback={<div className="h-10" />}>
      <CurrentUser />
    </Suspense>
  );
  return (
    <div className="flex min-h-screen">
      <aside className="bg-sidebar sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r lg:flex">
        <div className="flex h-14 items-center px-5">
          <Brand />
        </div>
        <div className="flex-1 px-3 py-2">
          <SidebarNav />
        </div>
        <div className="border-t p-3">{footer}</div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background/95 sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-3 lg:hidden">
          <MobileNav footer={footer} />
          <Brand />
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
