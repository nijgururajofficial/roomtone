"use client";

import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import type { ReactNode } from "react";
import { Onboarding } from "@/components/account/onboarding";
import { PageSkeleton } from "@/components/account/skeletons";
import { useAccount } from "@/lib/account";
import { useHydrated } from "@/lib/hooks";
import { LogoMark } from "./logo";
import { MobileNav, MobileTopBar } from "./mobile-nav";
import { Sidebar } from "./sidebar";

/**
 * Pages that stand on their own, outside the planner chrome. Checked by route
 * segment, not by address: signed-out visitors get /welcome at "/".
 */
const BARE = ["sign-in", "welcome"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const segment = useSelectedLayoutSegment();
  const hydrated = useHydrated();
  const mode = useAccount((s) => s.mode);
  const phase = useAccount((s) => s.phase);
  const loadError = useAccount((s) => s.loadError);
  const retryLoad = useAccount((s) => s.actions.retryLoad);

  if (segment && BARE.includes(segment)) return <>{children}</>;

  if (mode === "resolving" || !hydrated) {
    return (
      <div className="grid min-h-dvh place-items-center" aria-busy="true" aria-label="Opening your room">
        <div className="animate-pulse opacity-60">
          <LogoMark size={56} />
        </div>
      </div>
    );
  }

  if (mode === "account" && phase === "onboarding") return <Onboarding />;
  const loading = mode === "account" && phase === "loading";

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="fixed left-4 top-4 z-[80] -translate-y-24 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-bg transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <Sidebar />
      {/* The rail floats over the page; this keeps content clear of it. */}
      <div className="min-w-0 flex-1 rail:pl-[84px]">
        <MobileTopBar />
        <main id="main" className="px-4 pb-36 pt-2 sm:px-6 rail:pb-10 rail:pt-7 lg:px-7">
          {loading ? <PageSkeleton pathname={pathname} error={loadError} onRetry={retryLoad} /> : children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
