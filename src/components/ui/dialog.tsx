"use client";

import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

export function DialogContent({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <D.Portal>
      <D.Overlay className="rt-overlay fixed inset-0 z-50 bg-[color-mix(in_srgb,var(--scene-dark-scrim)_28%,transparent)] backdrop-blur-[6px]" />
      <D.Content
        className={cn(
          "rt-pop card fixed left-1/2 top-1/2 z-50 max-h-[88dvh] w-[min(92vw,30rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto bg-card-strong p-7",
          className,
        )}
      >
        <D.Title className="display pr-10 text-[1.7rem] leading-tight">{title}</D.Title>
        {description ? (
          <D.Description className="mt-1.5 text-sm text-ink-soft">{description}</D.Description>
        ) : (
          <D.Description className="sr-only">{title}</D.Description>
        )}
        <div className="mt-5">{children}</div>
        <D.Close
          className="absolute right-5 top-5 grid h-10 w-10 cursor-pointer place-items-center rounded-full text-ink-soft transition-colors hover:bg-well hover:text-ink"
          aria-label="Close"
        >
          <X size={18} />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}
