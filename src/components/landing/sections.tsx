"use client";

import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import {
  HARMONY_DAYS,
  HARMONY_ROWS,
  ICON,
  MARQUEE_LINES,
  MARQUEE_TRACKERS,
  NAV,
  QUESTIONS,
  ROOMS,
  STATS,
  type Room,
} from "./content";

/* ------------------------------------------------------------------ */

export function Marquees() {
  return (
    <div className="lp-wrap lp-marquees">
      <div className="lp-marquee">
        {[false, true].map((copy) => (
          <ul key={String(copy)} aria-hidden={copy || undefined}>
            {MARQUEE_TRACKERS.map(([icon, label]) => (
              <li key={label}>
                <span aria-hidden>{icon}</span>
                {label}
              </li>
            ))}
          </ul>
        ))}
      </div>
      <div className="lp-marquee lp-marquee-lines">
        {[false, true].map((copy) => (
          <ul key={String(copy)} aria-hidden={copy || undefined}>
            {MARQUEE_LINES.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function Harmony() {
  const [day, setDay] = useState(0);
  const { bars, note } = HARMONY_DAYS[day];
  return (
    <section className="lp-section lp-wrap lp-harmony" id="harmony" aria-labelledby="lp-harmony-title">
      <div data-reveal>
        <p className="lp-eyebrow lp-eyebrow-big">Harmony</p>
        <h2 id="lp-harmony-title">Not more productivity. Better proportion.</h2>
        <p className="lp-lead">
          Harmony watches how your day spreads across music, code, reading, and life, then suggests the smallest thing that would balance it. It rewards touching many things lightly over grinding one thing hard.
        </p>
        <p className="lp-aside">Balance, not burnout. That is the whole practice.</p>
      </div>
      <div className="lp-panel" data-reveal style={{ "--d": 1 } as React.CSSProperties}>
        <div className="lp-seg" role="group" aria-label="Compare two days">
          {HARMONY_DAYS.map((d, i) => (
            <button key={d.label} type="button" aria-pressed={day === i} onClick={() => setDay(i)}>
              {d.label}
            </button>
          ))}
        </div>
        <dl className="lp-bars">
          {HARMONY_ROWS.map((row) => (
            <div key={row.id} data-area={row.id}>
              <dt>{row.label}</dt>
              <dd>
                <i aria-hidden>
                  <i style={{ width: `${bars[row.id]}%` }} />
                </i>
                {bars[row.id]}%
              </dd>
            </div>
          ))}
        </dl>
        <p className="lp-panel-note" aria-live="polite" key={day}>
          {note}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export function Themes({ room, onChange }: { room: Room; onChange: (room: Room) => void }) {
  return (
    <section className="lp-section lp-center" id="themes" aria-labelledby="lp-themes-title">
      <div className="lp-wrap">
        <p className="lp-eyebrow" data-reveal>
          The theme gallery
        </p>
        <h2 id="lp-themes-title" className="lp-narrow" data-reveal>
          Tap a theme. The whole page moves in.
        </h2>
        <p className="lp-lead" data-reveal>
          This is exactly how it feels inside the app. Hero scene, cards, and ink all change together, so a dark theme feels like night, never a dark frame around a daylight picture.
        </p>
        <div className="lp-themes" role="group" aria-label="Themes">
          {ROOMS.map((r, i) => (
            <button
              key={r.id}
              type="button"
              className="lp-theme"
              aria-pressed={room === r.id}
              onClick={() => onChange(r.id)}
              data-reveal
              style={{ "--d": i % 3 } as React.CSSProperties}
            >
              <span className="lp-swatch" data-swatch-room={r.id} aria-hidden>
                <i />
                <b>{r.chip}</b>
              </span>
              <strong>{r.name}</strong>
              <span className="lp-theme-line">{r.line}</span>
              {room === r.id && <em>You are here</em>}
            </button>
          ))}
        </div>
        <p className="lp-footnote" data-reveal>
          Also inside, for nine themes in total: <strong>Follow the sky</strong>, which changes with your local time, <strong>Riso Zine</strong> for loud days, and{" "}
          <strong>Observatory</strong> for star charts and quiet focus.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const WEEK = [true, true, false, true, false, true, false];

export function Principles() {
  return (
    <section className="lp-section lp-wrap lp-principles" aria-labelledby="lp-principles-title">
      <p className="lp-eyebrow" data-reveal>
        Gentle principles
      </p>
      <h2 id="lp-principles-title" data-reveal>
        Pretty is the doorway. Gentle is the house.
      </h2>
      <div className="lp-bento">
        <article data-reveal>
          <h3>No streak shame</h3>
          <p>Missed yesterday, still counts today. Roomtone reports that you showed up, and leaves it at that. No broken chains, no red warnings.</p>
          <div className="lp-week">
            {WEEK.map((on, i) => (
              <span key={i} data-on={on || undefined} aria-hidden>
                {on ? ICON.check : "·"}
              </span>
            ))}
            <small>4 of the last 7 days</small>
          </div>
        </article>
        <article data-reveal style={{ "--d": 1 } as React.CSSProperties}>
          <h3>Nothing is lost</h3>
          <p>Pause or archive any tracker when life changes. Logged history, XP, and Harmony records stay exactly where you left them.</p>
          <div className="lp-kept" aria-hidden>
            <i />
            <i />
            <i />
          </div>
        </article>
        <article data-reveal>
          <h3>One tap to log</h3>
          <p>Timer, counter, number, yes or no, mood, or one honest line. Logging is never a form, and every log changes something in the scene.</p>
          <div className="lp-minis" aria-hidden>
            <span>Log 10 min</span>
            <span>+1 page</span>
            <span>Done</span>
            <span>+15 XP</span>
          </div>
        </article>
        <article data-reveal style={{ "--d": 1 } as React.CSSProperties}>
          <h3>Private by default</h3>
          <p>Your journal reads like a room, not a feed. Reflections belong to you, and the evening dims the dashboard around them.</p>
          <span className="lp-moonmark" aria-hidden>
            {ICON.moon}
          </span>
        </article>
      </div>
      <dl className="lp-stats">
        {STATS.map((s, i) => (
          <div key={s.label} data-reveal style={{ "--d": i } as React.CSSProperties}>
            <dt>{s.label}</dt>
            <dd>
              <CountUp to={s.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Counts up from zero the first time it scrolls into view. */
function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let frame = 0;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          setShown(0);
          return;
        }
        watch.disconnect();
        const began = performance.now();
        frame = requestAnimationFrame(function tick(now) {
          const p = Math.min(1, (now - began) / 900);
          setShown(Math.round(to * (1 - (1 - p) ** 3)));
          if (p < 1) frame = requestAnimationFrame(tick);
        });
      },
      { threshold: 0.4 },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, reduced]);

  return <span ref={ref}>{shown}</span>;
}

/* ------------------------------------------------------------------ */

export function Questions() {
  const id = useId();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="lp-section lp-wrap lp-faq" id="faq" aria-labelledby="lp-faq-title">
      <div data-reveal>
        <p className="lp-eyebrow">Questions</p>
        <h2 id="lp-faq-title">Small questions, soft answers.</h2>
        <p className="lp-lead">Everything a new roommate usually asks before moving in.</p>
      </div>
      <div className="lp-qs" data-reveal style={{ "--d": 1 } as React.CSSProperties}>
        {QUESTIONS.map(({ q, a }, i) => {
          const isOpen = open === i;
          return (
            <div key={q} className="lp-q" data-open={isOpen || undefined}>
              <h3>
                <button type="button" id={`${id}-q${i}`} aria-expanded={isOpen} aria-controls={`${id}-a${i}`} onClick={() => setOpen(isOpen ? null : i)}>
                  {q}
                  <span aria-hidden>+</span>
                </button>
              </h3>
              <div id={`${id}-a${i}`} className="lp-a" role="region" aria-labelledby={`${id}-q${i}`} inert={!isOpen}>
                <p>{a}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export function Closing({ enter }: { enter: string }) {
  return (
    <section className="lp-wrap lp-closing" aria-labelledby="lp-closing-title" data-reveal>
      <div className="lp-closing-stars" aria-hidden />
      <div className="lp-closing-moon" aria-hidden />
      <h2 id="lp-closing-title">
        Come home to <em>your day.</em>
      </h2>
      <p>Choose what your days hold, pick a light to live by, and let the room keep the lamp on for you.</p>
      <Link className="lp-btn" href={enter}>
        Start with your trackers
      </Link>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="lp-wrap lp-footer">
      <div className="lp-footer-row">
        <p>Roomtone. Your day, in a softer key.</p>
        <nav aria-label="Footer">
          {NAV.map((n) => (
            <a key={n.href} href={n.href}>
              {n.label}
            </a>
          ))}
        </nav>
        <p>Life · Journal · Plan · and whatever you add</p>
      </div>
      <p className="lp-wordmark" aria-hidden>
        Roomtone
      </p>
    </footer>
  );
}
