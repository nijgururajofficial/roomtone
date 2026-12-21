"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { SyncProvider } from "@/components/account/sync-provider";
import { useAccount } from "@/lib/account";
import { startSession } from "@/lib/session";
import { useRoomtone } from "@/lib/store";
import { CommandPalette } from "./command-palette";
import { ThemeSync } from "./theme-sync";
import { Toaster } from "./toaster";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } }),
  );
  const mode = useAccount((s) => s.mode);
  const user = useAccount((s) => s.user);

  useEffect(() => {
    void startSession();
    if (process.env.NODE_ENV !== "production") {
      Object.assign(window, { __roomtone: useRoomtone, __account: useAccount });
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        {children}
        {mode === "account" && user ? <SyncProvider key={user.id} user={user} /> : null}
        <ThemeSync />
        <Toaster />
        <CommandPalette />
      </MotionConfig>
    </QueryClientProvider>
  );
}
