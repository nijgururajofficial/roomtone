"use client";

import { Cloud, CloudCheck, CloudOff, CloudUpload } from "lucide-react";
import { useAccount } from "@/lib/account";
import { cn } from "@/lib/utils";

export const SYNC_LABEL = {
  synced: { icon: CloudCheck, text: "Synced" },
  saving: { icon: CloudUpload, text: "Saving…" },
  offline: { icon: CloudOff, text: "Offline · saved here" },
  retrying: { icon: Cloud, text: "Will retry soon" },
} as const;

/** A quiet line saying whether the latest changes have reached the account. */
export function SyncStatus({ className }: { className?: string }) {
  const mode = useAccount((s) => s.mode);
  const status = useAccount((s) => s.sync.status);
  const needsMigration = useAccount((s) => s.sync.needsMigration);
  if (mode !== "account") return null;
  const { icon: Icon, text } = needsMigration
    ? { icon: CloudOff, text: "Trackers saved here until the database is updated" }
    : SYNC_LABEL[status];
  return (
    <span role="status" className={cn("flex items-center gap-1.5 text-[0.72rem] text-ink-faint", className)}>
      <Icon size={13} strokeWidth={1.8} aria-hidden />
      {text}
    </span>
  );
}
