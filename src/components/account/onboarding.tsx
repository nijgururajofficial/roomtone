"use client";

import { ArrowLeft, ArrowRight, Sprout, Luggage } from "lucide-react";
import { useMemo, useState } from "react";
import { useAccount, type OnboardingChoice } from "@/lib/account";
import { buildSeed } from "@/lib/seed";
import { plural } from "@/lib/utils";
import { TrackerPicker } from "@/components/trackers/tracker-picker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LogoMark } from "../shell/logo";
import { MeadowBackdrop } from "./meadow-backdrop";
import { readDeviceData } from "./sync-provider";

/** First sign-in: begin empty, or carry this browser's demo data into the account. */
export function Onboarding() {
  const name = useAccount((s) => s.displayName ?? s.user?.name ?? null);
  const email = useAccount((s) => s.user?.email ?? null);
  const { finishOnboarding, signOut } = useAccount((s) => s.actions);
  const [picked, setPicked] = useState<OnboardingChoice | null>(null);
  // A fresh start asks what the days should hold before the meadow opens.
  const [step, setStep] = useState<"start" | "trackers">("start");

  const device = useMemo(() => {
    const d = readDeviceData();
    const data = d ?? buildSeed();
    return {
      fromDemo: !d,
      summary: [
        plural(data.logs.length, "moment"),
        plural(data.songs.length, "song"),
        plural(data.books.length, "book"),
      ].join(", "),
    };
  }, []);

  const choose = (c: OnboardingChoice) => {
    if (c === "fresh") {
      setStep("trackers");
      return;
    }
    setPicked(c);
    finishOnboarding(c);
  };

  const options: { id: OnboardingChoice; icon: typeof Sprout; title: string; body: string; tint: string }[] = [
    {
      id: "fresh",
      icon: Sprout,
      title: "Start with an empty meadow",
      body: "Choose what to track, then log your first moment. Nothing is carried over.",
      tint: "var(--reading-tint)",
    },
    {
      id: "device",
      icon: Luggage,
      title: device.fromDemo ? "Begin with the demo meadow" : "Bring what's on this device",
      body: `${device.summary} move into your account. You can clear them later in Settings.`,
      tint: "var(--guitar-tint)",
    },
  ];

  return (
    <>
      <MeadowBackdrop />
      <main className="relative z-10 grid min-h-dvh place-items-center px-4 py-10">
        <div
          className={cn(
            "w-full rounded-[32px] bg-card-strong p-7 shadow-lift backdrop-blur-xl sm:p-9",
            step === "trackers" ? "max-w-[44rem]" : "max-w-[34rem]",
          )}
        >
          <LogoMark size={40} />
          {step === "trackers" ? (
            <>
              <h1 className="display mt-6 text-[2.1rem] leading-tight">What do you want your days to hold?</h1>
              <p className="mb-6 mt-2 text-ink-soft">Pick three to six. Today will show just these, and Harmony will balance across them.</p>
              <TrackerPicker
                submit={picked ? "Opening your meadow…" : "Start my meadow"}
                secondary={
                  <Button variant="ghost" onClick={() => setStep("start")} disabled={!!picked}>
                    <ArrowLeft size={15} /> Back
                  </Button>
                }
                onDone={(ids) => {
                  if (picked) return;
                  setPicked("fresh");
                  finishOnboarding("fresh", ids);
                }}
              />
            </>
          ) : (
            <>
              <h1 className="display mt-6 text-[2.1rem] leading-tight">{name ? `Welcome, ${name}.` : "Welcome."}</h1>
              <p className="mt-2 text-ink-soft">Your account is ready. How would you like to begin?</p>

              <div className="mt-7 flex flex-col gap-3">
                {options.map((o) => {
                  const Icon = o.icon;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      disabled={picked !== null}
                      onClick={() => choose(o.id)}
                      className="group flex cursor-pointer items-start gap-4 rounded-[24px] p-5 text-left transition-transform duration-300 ease-[var(--ease-gentle)] hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-default disabled:opacity-70"
                      style={{ background: `linear-gradient(150deg, ${o.tint}, var(--card) 85%)` }}
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-card-strong" aria-hidden>
                        <Icon size={20} strokeWidth={1.7} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2 font-semibold">
                          {o.title}
                          <ArrowRight size={16} className="shrink-0 opacity-40 transition-opacity group-hover:opacity-80" aria-hidden />
                        </span>
                        <span className="mt-1 block text-sm text-ink-soft">{o.body}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <p className="mt-7 text-center text-xs text-ink-faint">
            {email ? <>Signed in as {email}. </> : null}
            <button type="button" onClick={() => void signOut(true)} className="cursor-pointer font-semibold underline underline-offset-4 hover:text-ink">
              Not you? Sign out
            </button>
          </p>
        </div>
      </main>
    </>
  );
}
