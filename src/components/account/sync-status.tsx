"use client";

import { Cloud, CloudCheck, CloudUpload } from "lucide-react";
import { useAccount } from "@/lib/account";
import { cn } from "@/lib/utils";

/** One calm line for every kind of waiting: nothing is lost, and it sends itself when it can. */
const PENDING = { icon: Cloud, text: "Saved on this device · Sync pending" } as const;

export const SYNC_LABEL = {
  synced: { icon: CloudCheck, text: "Synced" },
  saving: { icon: CloudUpload, text: "Saving…" },
  offline: PENDING,
  retrying: PENDING,
} as const;

/** A quiet line saying whether the latest changes have reached the account. */
export function SyncStatus({ className }: { className?: string }) {
  const mode = useAccount((s) => s.mode);
  const status = useAccount((s) => s.sync.status);
  const needsMigration = useAccount((s) => s.sync.needsMigration);
  if (mode !== "account") return null;
  const { icon: Icon, text } = needsMigration ? PENDING : SYNC_LABEL[status];
  return (
    <span role="status" className={cn("flex items-center gap-1.5 text-[0.72rem] text-ink-faint", className)}>
      <Icon size={13} strokeWidth={1.8} aria-hidden />
      {text}
    </span>
  );
}
