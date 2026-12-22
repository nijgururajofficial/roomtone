"use client";

import type { ReactNode } from "react";
import { Landscape } from "@/components/scene/landscape";
import type { Focus } from "@/components/scene/palette";
import { useSceneState } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export const PAGE_FOCUS = {
  music: { x: 330, y: 505, width: 660 },
  code: { x: 500, y: 515, width: 600 },
  reading: { x: 820, y: 560, width: 640 },
  life: { x: 560, y: 470, width: 1200 },
  journal: { x: 980, y: 380, width: 800 },
  plan: { x: 520, y: 400, width: 1200 },
  archive: { x: 760, y: 520, width: 900 },
  trackers: { x: 700, y: 450, width: 1100 },
  settings: { x: 600, y: 300, width: 1200 },
} satisfies Record<string, Focus>;

export function PageHeader({
  title,
  lead,
  focus,
  children,
  className,
}: {
  title: string;
  lead: string;
  focus: Focus;
  children?: ReactNode;
  className?: string;
}) {
  const scene = useSceneState();
  const dark = scene.time === "night" && !scene.rainy;
  return (
    <section
      className={cn("relative isolate h-[230px] overflow-hidden rounded-[var(--radius-hero)] shadow-lift sm:h-[260px]", className)}
      aria-labelledby="page-title"
    >
      <Landscape scene={scene} focus={focus} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: dark
            ? "linear-gradient(90deg, rgba(36,27,48,0.78) 0%, rgba(36,27,48,0.4) 42%, rgba(36,27,48,0) 70%)"
            : "linear-gradient(90deg, rgba(255,248,238,0.88) 0%, rgba(255,248,238,0.55) 40%, rgba(255,248,238,0) 68%)",
        }}
      />
      <div className={cn("relative z-10 flex h-full flex-col justify-end gap-3 p-6 sm:p-9", dark ? "text-[#f7ecf2]" : "text-[#4b2e4f]")}>
        <div className="max-w-md">
          <h1 id="page-title" className="display text-[2.6rem] leading-none sm:text-[3.2rem]">
            {title}
          </h1>
          <p className={cn("mt-2.5 text-[0.98rem] leading-relaxed", dark ? "text-[#eadcee]" : "text-[#5e4361]")}>{lead}</p>
        </div>
        {children}
      </div>
    </section>
  );
}
