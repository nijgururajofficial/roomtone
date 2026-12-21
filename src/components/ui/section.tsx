import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHead({ title, lead, action, className, id }: { title: string; lead?: string; action?: ReactNode; className?: string; id?: string }) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <h2 id={id} className="display text-[1.6rem] leading-tight">{title}</h2>
        {lead && <p className="mt-1 text-sm text-ink-soft">{lead}</p>}
      </div>
      {action}
    </div>
  );
}
