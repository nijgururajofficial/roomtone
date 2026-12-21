import type { ReactNode } from "react";

export function EmptyState({ title, hint, action, icon }: { title: string; hint?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-[22px] bg-well px-6 py-8 text-center">
      {icon && <div className="mb-1 text-ink-faint">{icon}</div>}
      <p className="display text-xl">{title}</p>
      {hint && <p className="max-w-xs text-sm text-ink-soft">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
