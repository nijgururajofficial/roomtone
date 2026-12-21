"use client";

import { format } from "date-fns";
import { fromKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

/**
 * One series of daily values. Bars sit on the baseline with rounded tops,
 * an optional dashed goal line, hover/focus tooltips, and a screen-reader table.
 */
export function WeekBars({
  days,
  values,
  color,
  format: fmt,
  goal,
  title,
  height = 132,
}: {
  days: string[];
  values: number[];
  color: string;
  format: (v: number) => string;
  goal?: number;
  title: string;
  height?: number;
}) {
  const max = Math.max(goal ?? 0, ...values, 1) * 1.08;
  const goalPct = goal ? (goal / max) * 100 : null;
  const todayIdx = days.length - 1;
  return (
    <figure className="m-0">
      <div className="relative" style={{ height }}>
        {goalPct != null && (
          <div className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-ink-faint/50" style={{ bottom: `${goalPct}%` }}>
            <span className="absolute -top-[11px] left-0 rounded-full bg-card-strong px-2 py-0.5 text-[0.66rem] font-semibold text-ink-soft shadow-[0_0_0_1px_var(--line)]">
              goal {fmt(goal!)}
            </span>
          </div>
        )}
        <div className="absolute inset-0 flex items-end gap-[2px]" aria-hidden>
          {values.map((v, i) => (
            <div key={days[i]} tabIndex={0} className="group relative flex h-full flex-1 cursor-default items-end justify-center" aria-label={`${format(fromKey(days[i]), "EEEE")}: ${fmt(v)}`}>
              <div className={cn("h-full w-[min(22px,62%)] overflow-hidden rounded-t-[4px] transition-opacity duration-300", i !== todayIdx && "opacity-75 group-hover:opacity-100")}>
                <div
                  className="h-full w-full rounded-t-[4px] transition-transform duration-500 ease-[var(--ease-gentle)]"
                  style={{ transform: `translateY(${100 - Math.max(v > 0 ? 3 : 0, (v / max) * 100)}%)`, background: color }}
                />
              </div>
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-xl bg-card-strong px-2.5 py-1.5 text-xs shadow-soft group-hover:block group-focus-visible:block">
                <span className="font-semibold text-ink">{fmt(v)}</span>
                <span className="text-ink-soft"> · {format(fromKey(days[i]), "EEE d")}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex gap-[2px] border-t border-line pt-2 text-center text-[0.7rem] text-ink-soft" aria-hidden>
        {days.map((d, i) => (
          <span key={d} className={cn("flex-1", i === todayIdx && "font-semibold text-ink")}>
            {i === todayIdx ? "Today" : format(fromKey(d), "EEEEE")}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {days.map((d, i) => (
            <tr key={d}>
              <th scope="row">{format(fromKey(d), "EEEE, MMMM d")}</th>
              <td>{fmt(values[i])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
