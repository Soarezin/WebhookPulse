import type { ReactNode } from "react";
import Link from "next/link";
import { SessionProvider } from "@/components/session-provider";
import { UserMenu } from "@/components/user-menu";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <div className="min-h-screen bg-zinc-50">
        <header className="border-b bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
            <div className="flex items-center gap-6">
              <Link href="/app" className="text-sm font-semibold">
                WebhookPulse
              </Link>
              <nav className="flex items-center gap-3 text-sm text-zinc-600">
                <Link className="hover:text-black" href="/app/endpoints">
                  Endpoints
                </Link>
                <Link className="hover:text-black" href="/app/alerts">
                  Alerts
                </Link>
                <Link className="hover:text-black" href="/app/billing">
                  Billing
                </Link>
              </nav>
            </div>
            <UserMenu />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-6">{children}</main>
      </div>
    </SessionProvider>
  );
}
