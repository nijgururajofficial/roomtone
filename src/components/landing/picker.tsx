"use client";

import { useId, useState } from "react";
import {
  BUILDER_ICONS,
  BUILDER_TYPES,
  BUILT_IN,
  customAsTracker,
  DEFAULT_PICKS,
  FIRST_CUSTOM,
  ICON,
  LIBRARY,
  roomAdvice,
  TINTS,
  type CustomTracker,
  type RoomTracker,
} from "./content";

/** Choose what the room holds, and build one tracker of your own. */
export function Trackers() {
  const [picks, setPicks] = useState<string[]>(DEFAULT_PICKS);
  const [custom, setCustom] = useState<CustomTracker>(FIRST_CUSTOM);

  const toggle = (id: string) => setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const made = customAsTracker(custom);
  const chosen = [...LIBRARY.filter((t) => picks.includes(t.id)), ...(picks.includes("custom") ? [made] : [])];
  const room = [...BUILT_IN, ...chosen];

  return (
    <>
      <section className="lp-section lp-center" id="trackers" aria-labelledby="lp-trackers-title">
        <div className="lp-wrap">
          <p className="lp-eyebrow" data-reveal>
            The tracker picker
          </p>
          <h2 id="lp-trackers-title" data-reveal>
            What should your days hold?
          </h2>
          <p className="lp-lead" data-reveal>
            Life, Journal, and Plan come with the room. Everything else is up to you. Tap a few things you care about and watch your dashboard take shape, right here.
          </p>

          <div className="lp-picks" role="group" aria-label="Trackers for your room" data-reveal>
            {BUILT_IN.map((t) => (
              <span key={t.id} className="lp-pick lp-pick-fixed">
                <span aria-hidden>{t.icon}</span> {t.name} · always in
              </span>
            ))}
            {[...LIBRARY, { id: "custom", name: "Custom", icon: ICON.spark }].map((t) => (
              <button key={t.id} type="button" className="lp-pick" aria-pressed={picks.includes(t.id)} onClick={() => toggle(t.id)}>
                <span aria-hidden>{t.icon}</span> {t.name}
              </button>
            ))}
          </div>
          <p className="lp-advice" aria-live="polite" data-reveal>
            {roomAdvice(room.length)}
          </p>

          <div className="lp-room" data-reveal>
            <div className="lp-room-head">
              <h3>Your room, so far</h3>
              <p>
                {room.length} trackers · 3 built in, {chosen.length} chosen by you
              </p>
            </div>
            <ul className="lp-room-grid">
              {room.map((t) => (
                <RoomCard key={t.id} tracker={t} />
              ))}
            </ul>
          </div>

          <div className="lp-actions" data-reveal>
            <a className="lp-btn lp-btn-main" href="#builder">
              Build a custom tracker
            </a>
            <a className="lp-btn lp-btn-card" href="#harmony">
              See how Harmony balances it
            </a>
          </div>
        </div>
      </section>

      <Builder custom={custom} onChange={(next) => setCustom((c) => ({ ...c, ...next }))} preview={made} />
    </>
  );
}

function RoomCard({ tracker }: { tracker: RoomTracker }) {
  return (
    <li className="lp-room-card" data-tint={tracker.tint}>
      <span className="lp-room-icon" aria-hidden>
        {tracker.icon}
      </span>
      <strong>{tracker.name}</strong>
      <span>{tracker.detail}</span>
      <small>{tracker.kind}</small>
      <i className="lp-fill" aria-hidden>
        <i style={{ width: `${tracker.fill}%` }} />
      </i>
    </li>
  );
}

function Builder({ custom, onChange, preview }: { custom: CustomTracker; onChange: (next: Partial<CustomTracker>) => void; preview: RoomTracker }) {
  const id = useId();
  return (
    <section className="lp-wrap lp-builder" id="builder" aria-labelledby={`${id}-title`} data-reveal>
      <div>
        <p className="lp-eyebrow">Custom tracker builder</p>
        <h3 id={`${id}-title`}>If it matters to you, it can be tracked.</h3>

        <label className="lp-label" htmlFor={`${id}-name`}>
          Name
        </label>
        <input
          id={`${id}-name`}
          className="lp-input"
          value={custom.name}
          maxLength={40}
          autoComplete="off"
          placeholder="Your tracker"
          onChange={(e) => onChange({ name: e.target.value })}
        />

        <p className="lp-label" id={`${id}-type`}>
          Type
        </p>
        <div className="lp-seg" role="group" aria-labelledby={`${id}-type`}>
          {BUILDER_TYPES.map((t) => (
            <button key={t.id} type="button" aria-pressed={custom.type === t.id} onClick={() => onChange({ type: t.id })}>
              {t.label}
            </button>
          ))}
        </div>

        <p className="lp-label" id={`${id}-icon`}>
          Icon
        </p>
        <div className="lp-icons" role="group" aria-labelledby={`${id}-icon`}>
          {BUILDER_ICONS.map((i) => (
            <button key={i.label} type="button" aria-label={i.label} aria-pressed={custom.icon === i.glyph} onClick={() => onChange({ icon: i.glyph })}>
              {i.glyph}
            </button>
          ))}
        </div>

        <p className="lp-label" id={`${id}-tint`}>
          Tint
        </p>
        <div className="lp-tints" role="group" aria-labelledby={`${id}-tint`}>
          {TINTS.map((t) => (
            <button key={t.id} type="button" data-swatch={t.id} aria-label={t.label} aria-pressed={custom.tint === t.id} onClick={() => onChange({ tint: t.id })} />
          ))}
        </div>
      </div>

      <div className="lp-preview">
        <div className="lp-preview-card" data-tint={preview.tint}>
          <span className="lp-room-icon" aria-hidden>
            {preview.icon}
          </span>
          <strong>{preview.name}</strong>
          <span>{preview.detail}</span>
          <span>Every day · target 30 min · notes float when you log</span>
          <small>{preview.kind}</small>
          <i className="lp-fill" aria-hidden>
            <i style={{ width: `${preview.fill}%` }} />
          </i>
        </div>
        <p>This is the exact card that will sit on your Today page. Pick the Custom chip above and it joins your room preview too.</p>
      </div>
    </section>
  );
}
