import { CloudOff } from "lucide-react";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function Bone({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden className={cn("rt-skeleton rounded-full", className)} style={style} />;
}

const TINTS = ["var(--guitar-tint)", "var(--code-tint)", "var(--reading-tint)", "var(--life-tint)"];

function CardBones({ tint, lines = 2, className }: { tint?: string; lines?: number; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("card flex flex-col gap-4 p-6", className)}
      style={tint ? { background: `linear-gradient(160deg, ${tint}, var(--card) 75%)` } : undefined}
    >
      <div className="flex items-center justify-between">
        <Bone className="h-11 w-11" />
        <Bone className="h-[72px] w-[72px]" />
      </div>
      <Bone className="h-6 w-2/5" />
      {Array.from({ length: lines }, (_, i) => (
        <Bone key={i} className="h-3.5" style={{ width: `${70 - i * 18}%` }} />
      ))}
    </div>
  );
}

function Problem({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="card mx-auto mt-10 flex max-w-md flex-col items-center gap-4 p-8 text-center">
      <CloudOff size={28} className="text-ink-soft" aria-hidden />
      <p className="text-ink-soft">{message}</p>
      <Button variant="solid" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

/** Stand-ins shaped like the page that's loading, so nothing jumps when data arrives. */
export function PageSkeleton({ pathname, error, onRetry }: { pathname: string; error?: string | null; onRetry: () => void }) {
  if (error) return <Problem message={error} onRetry={onRetry} />;
  const home = pathname === "/";
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-6">
      <span className="sr-only">Loading your meadow</span>
      {home ? (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex min-w-0 flex-col gap-6">
            <div
              aria-hidden
              className="relative h-[420px] overflow-hidden rounded-[36px] shadow-soft"
              style={{ background: "linear-gradient(180deg, #e9dcf3 0%, #f8d9cf 46%, #f3e3c8 62%, #cfe0bf 100%)" }}
            >
              <div className="rt-skeleton absolute inset-0 opacity-60" />
              <div className="absolute left-8 top-10 flex w-1/2 flex-col gap-4">
                <Bone className="h-3 w-32 bg-white/50" />
                <Bone className="h-12 w-4/5 bg-white/50" />
                <Bone className="h-4 w-3/5 bg-white/40" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6 min-[1680px]:grid-cols-4">
              {TINTS.map((t) => (
                <CardBones key={t} tint={t} />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-6">
            <CardBones lines={4} />
            <CardBones lines={2} />
            <Bone className="h-24 rounded-[28px]" />
          </div>
        </div>
      ) : (
        <>
          <div
            aria-hidden
            className="relative h-[230px] overflow-hidden rounded-[32px] shadow-soft"
            style={{ background: "linear-gradient(180deg, #e9dcf3 0%, #f8d9cf 55%, #cfe0bf 100%)" }}
          >
            <div className="rt-skeleton absolute inset-0 opacity-60" />
            <div className="absolute bottom-8 left-8 flex w-1/2 flex-col gap-3">
              <Bone className="h-10 w-2/5 bg-white/50" />
              <Bone className="h-4 w-3/5 bg-white/40" />
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <CardBones lines={4} tint="var(--code-tint)" />
            <CardBones lines={3} tint="var(--reading-tint)" />
          </div>
        </>
      )}
    </div>
  );
}

