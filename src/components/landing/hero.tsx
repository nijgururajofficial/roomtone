"use client";

import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { HERO_ROWS, HERO_XP, readHarmony, ROOMS, TOUR, type LogId, type Room } from "./content";
import { HeroScene } from "./scene";

/** After someone logs something, the tour waits this long before carrying on. */
const TOUR_REST = 12_000;

type Float = { id: number; row: LogId; glyph: string; dx: number };

export function Hero({ room, enter }: { room: Room; enter: string }) {
  const roomName = ROOMS.find((r) => r.id === room)!.name;
  return (
    <section className="lp-hero lp-wrap" id="top" aria-labelledby="lp-title">
      <HeroScene />
      <div className="lp-hero-grid">
        <div className="lp-hero-copy">
          <p className="lp-eyebrow">A cozy life dashboard</p>
          <h1 id="lp-title">
            Your day, in a <em>softer key.</em>
          </h1>
          <p className="lp-lead">
            Roomtone holds your guitar practice, deep work, reading, journal, and plans in one calm place, and the room itself changes as your day does.
          </p>
          <div className="lp-actions">
            <Link className="lp-btn lp-btn-main" href={enter}>
              Start your room
            </Link>
            <a className="lp-btn lp-btn-glass" href="#day">
              See your day unfold
            </a>
          </div>
          <p className="lp-waiting">
            <span className="lp-pulse" aria-hidden />
            Life, Journal, and Plan are already waiting inside.
          </p>
        </div>
        <TodayCard />
      </div>
      <div className="lp-scene-chips">
        <span aria-live="polite">
          Now wearing <strong>{roomName}</strong>
        </span>
        <span>Peach sunset, lavender sky, sage hills</span>
      </div>
    </section>
  );
}

function TodayCard() {
  const reduced = useReducedMotion();
  const [amounts, setAmounts] = useState<Record<LogId, number>>(
    () => Object.fromEntries(HERO_ROWS.map((r) => [r.id, r.start])) as Record<LogId, number>,
  );
  const [xp, setXp] = useState(HERO_XP);
  const [step, setStep] = useState(0);
  const [resting, setResting] = useState(false);
  const [floats, setFloats] = useState<Float[]>([]);
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextFloat = useRef(0);
  const { shares, status, note } = readHarmony(amounts);

  useEffect(
    () => () => {
      if (rest.current) clearTimeout(rest.current);
    },
    [],
  );

  const log = (row: (typeof HERO_ROWS)[number]) => {
    setAmounts((a) => ({ ...a, [row.id]: a[row.id] + row.step }));
    setXp((x) => x + row.xp);
    setStep(row.id === "guitar" ? 0 : 1);
    setResting(true);
    if (rest.current) clearTimeout(rest.current);
    rest.current = setTimeout(() => setResting(false), TOUR_REST);
    if (!reduced) {
      const first = nextFloat.current;
      nextFloat.current += 3;
      setFloats((f) => [...f, ...[-18, 4, 22].map((dx, i) => ({ id: first + i, row: row.id, glyph: row.note, dx }))]);
    }
  };

  const playing = !reduced && !resting;

  return (
    <div className="lp-today">
      <div className="lp-today-head" data-lit={step === 2 || undefined}>
        <h2>Today, in your room</h2>
        <span className="lp-xp">
          <Count value={xp} /> XP
        </span>
      </div>

      {HERO_ROWS.map((row) => {
        const amount = amounts[row.id];
        const done = amount >= row.goal;
        return (
          <div key={row.id} className="lp-log" data-lit={(step === 0 && row.id === "guitar") || undefined}>
            <span className={`lp-tile lp-tile-${row.id}`} aria-hidden>
              {row.icon}
            </span>
            <div className="lp-log-text">
              <strong>{row.name}</strong>
              <span>
                {amount} of {row.goal} {row.unit}
                {done && ` · ${row.done}`}
              </span>
            </div>
            <div className="lp-log-end">
              <Ring value={Math.min(1, amount / row.goal)} area={row.id} />
              <button type="button" className="lp-logbtn" onClick={() => log(row)} aria-label={`${row.action} of ${row.name}`}>
                {row.action}
                {floats
                  .filter((f) => f.row === row.id)
                  .map((f, i) => (
                    <span
                      key={f.id}
                      className="lp-float"
                      aria-hidden
                      style={{ "--dx": `${f.dx}px`, animationDelay: `${(i % 3) * 90}ms` } as React.CSSProperties}
                      onAnimationEnd={() => setFloats((all) => all.filter((x) => x.id !== f.id))}
                    >
                      {f.glyph}
                    </span>
                  ))}
              </button>
            </div>
          </div>
        );
      })}

      <div className="lp-mix" data-lit={step === 1 || undefined}>
        <div className="lp-mix-head">
          <span>Harmony</span>
          <span aria-live="polite">{status}</span>
        </div>
        <div className="lp-mix-bar" aria-hidden>
          {shares.map((s) => (
            <span key={s.id} data-area={s.id} style={{ flexGrow: s.value }} />
          ))}
        </div>
        <ul className="lp-legend">
          {shares.map((s) => (
            <li key={s.id} data-area={s.id}>
              {s.label} <strong>{s.percent}%</strong>
            </li>
          ))}
        </ul>
        <p>{note}</p>
      </div>

      <div className="lp-tour" role="group" aria-label="What the card is showing">
        {TOUR.map((t, i) => (
          <button key={t.label} type="button" className="lp-tourchip" aria-pressed={step === i} onClick={() => setStep(i)}>
            {step === i && playing && (
              <span className="lp-tourfill" aria-hidden onAnimationEnd={() => setStep((s) => (s + 1) % TOUR.length)} />
            )}
            <span>{t.label}</span>
          </button>
        ))}
      </div>
      <p className="lp-tournote" key={step}>
        {TOUR[step].note}
      </p>
    </div>
  );
}

function Ring({ value, area }: { value: number; area: LogId }) {
  const r = 18.1;
  const length = 2 * Math.PI * r;
  return (
    <svg className="lp-ring" width="42" height="42" viewBox="0 0 42 42" aria-hidden>
      <circle cx="21" cy="21" r={r} />
      <circle cx="21" cy="21" r={r} data-area={area} strokeDasharray={length} strokeDashoffset={length * (1 - value)} />
    </svg>
  );
}

/** A number that counts to its new value instead of jumping. */
function Count({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    const began = performance.now();
    const length = reduced ? 0 : 500;
    let frame = requestAnimationFrame(function tick(now) {
      const p = length === 0 ? 1 : Math.min(1, (now - began) / length);
      const current = Math.round(start + (value - start) * (1 - (1 - p) ** 3));
      from.current = current;
      setShown(current);
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  return <>{shown}</>;
}
