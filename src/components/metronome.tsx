"use client";

import { Minus, Play, Plus, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Metronome() {
  const [bpm, setBpm] = useState(72);
  const [beats, setBeats] = useState(4);
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(-1);
  const ctx = useRef<AudioContext | null>(null);
  const nextTime = useRef(0);
  const count = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const bpmRef = useRef(bpm);
  const beatsRef = useRef(beats);
  const taps = useRef<number[]>([]);

  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);
  useEffect(() => {
    beatsRef.current = beats;
  }, [beats]);

  const click = (time: number, accent: boolean) => {
    const c = ctx.current!;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.frequency.value = accent ? 1320 : 880;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(accent ? 0.45 : 0.28, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
    osc.connect(gain).connect(c.destination);
    osc.start(time);
    osc.stop(time + 0.08);
  };

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setPlaying(false);
    setBeat(-1);
  }, []);

  const start = () => {
    if (!ctx.current) ctx.current = new AudioContext();
    void ctx.current.resume();
    count.current = 0;
    nextTime.current = ctx.current.currentTime + 0.06;
    timer.current = setInterval(() => {
      const c = ctx.current!;
      while (nextTime.current < c.currentTime + 0.12) {
        const n = count.current % beatsRef.current;
        click(nextTime.current, n === 0);
        const delay = Math.max(0, (nextTime.current - c.currentTime) * 1000);
        setTimeout(() => setBeat(n), delay);
        nextTime.current += 60 / bpmRef.current;
        count.current++;
      }
    }, 25);
    setPlaying(true);
  };

  useEffect(() => () => stop(), [stop]);

  const tap = () => {
    const now = performance.now();
    taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    if (taps.current.length >= 2) {
      const gaps = taps.current.slice(1).map((t, i) => t - taps.current[i]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      setBpm(Math.max(40, Math.min(208, Math.round(60000 / avg))));
    }
  };

  const tempoName = bpm < 66 ? "Adagio" : bpm < 76 ? "Andante" : bpm < 108 ? "Moderato" : bpm < 132 ? "Allegro" : "Presto";

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="display text-[3.6rem] leading-none tabular" aria-live="polite">
            {bpm}
            <span className="ml-2 font-sans text-base font-semibold text-ink-soft">bpm</span>
          </div>
          <p className="mt-1 text-sm text-ink-soft">{tempoName}</p>
        </div>
        <div className="flex gap-2 pb-2" aria-hidden>
          {Array.from({ length: beats }, (_, i) => (
            <span
              key={i}
              className={cn(
                "h-3.5 w-3.5 rounded-full transition-all duration-100",
                beat === i ? (i === 0 ? "scale-125 bg-guitar" : "scale-110 bg-lavender") : "bg-well-strong",
              )}
            />
          ))}
        </div>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <Button size="icon-sm" variant="soft" onClick={() => setBpm((b) => Math.max(40, b - 1))} aria-label="Slower">
          <Minus size={16} />
        </Button>
        <input
          type="range"
          min={40}
          max={208}
          value={bpm}
          onChange={(e) => setBpm(Number(e.target.value))}
          className="rt-range flex-1"
          style={{ ["--thumb" as string]: "var(--peach)" }}
          aria-label="Tempo in beats per minute"
        />
        <Button size="icon-sm" variant="soft" onClick={() => setBpm((b) => Math.min(208, b + 1))} aria-label="Faster">
          <Plus size={16} />
        </Button>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button variant="solid" onClick={playing ? stop : start}>
          {playing ? <Square size={14} /> : <Play size={16} />}
          {playing ? "Stop" : "Start"}
        </Button>
        <Button variant="soft" onClick={tap}>
          Tap tempo
        </Button>
        <div role="radiogroup" aria-label="Beats per bar" className="ml-auto inline-flex rounded-full bg-well p-1">
          {[2, 3, 4, 6].map((b) => (
            <button
              key={b}
              type="button"
              role="radio"
              aria-checked={beats === b}
              onClick={() => setBeats(b)}
              className={cn("h-8 min-w-9 cursor-pointer rounded-full px-2 text-sm font-semibold", beats === b ? "bg-card-strong text-ink shadow-soft" : "text-ink-soft")}
            >
              {b === 6 ? "6/8" : `${b}/4`}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
