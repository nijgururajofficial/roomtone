"use client";

import { useEffect, useRef, useState } from "react";
import { DAY_ROWS, DAY_STEPS } from "./content";
import { DayHills } from "./scene";

const LAST = DAY_STEPS.length - 1;

/**
 * A tall section whose stage stays put while you scroll through it: each
 * fifth of the way is another hour of the day.
 */
export function DayScroll() {
  const section = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const room = box.height - window.innerHeight;
      const progress = room > 0 ? -box.top / room : 0;
      setStep(Math.max(0, Math.min(LAST, Math.floor(progress * DAY_STEPS.length))));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  /** Scroll to the middle of a step's stretch. */
  const goTo = (i: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const room = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (room * (i + 0.5)) / DAY_STEPS.length });
  };

  return (
    <section className="lp-day" id="day" ref={section} aria-label="The living day scroll">
      <div className="lp-day-stage">
        <div className="lp-wrap lp-day-grid">
          <div className="lp-day-copy">
            <p className="lp-eyebrow lp-eyebrow-warm">The living day scroll</p>
            {/* Every hour stays in the page for screen readers; only the current one is drawn. */}
            {DAY_STEPS.map((s, i) => (
              <div key={s.id} className={i === step ? "lp-day-step" : "lp-sr"}>
                <p className="lp-day-name">{s.name}</p>
                <h2>{s.title}</h2>
                <p className="lp-day-body">{s.body}</p>
              </div>
            ))}
            <div className="lp-dots">
              {DAY_STEPS.map((s, i) => (
                <button key={s.id} type="button" aria-label={s.name} aria-current={i === step ? "step" : undefined} onClick={() => goTo(i)}>
                  <span />
                </button>
              ))}
              <span className="lp-dots-count" aria-hidden>
                {step + 1} / {DAY_STEPS.length}
              </span>
            </div>
            <p className="lp-day-hint">Keep scrolling. The room changes with the hour.</p>
          </div>

          <div className="lp-day-card" data-step={DAY_STEPS[step].id} aria-hidden>
            {DAY_STEPS.map((s, i) => (
              <div key={s.id} className={`lp-day-sky lp-day-sky-${s.id}`} data-on={i === step || undefined} />
            ))}
            <div className="lp-day-stars" />
            <div className="lp-day-sun" />
            <DayHills />
            <span className="lp-day-time">{DAY_STEPS[step].time}</span>
            <div className="lp-day-rows">
              {DAY_ROWS.map((row, i) => (
                <div key={row.id} className="lp-day-row" data-on={i === step || undefined}>
                  <span className={`lp-tile lp-tile-day-${row.id}`}>{row.icon}</span>
                  <div className="lp-day-text">
                    <strong>{row.name}</strong>
                    <span>{row.detail}</span>
                    <i className="lp-day-track">
                      <i data-row={row.id} style={{ width: i === step ? `${row.fill}%` : 0 }} />
                    </i>
                  </div>
                  <span className="lp-xp">+{row.xp} XP</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
