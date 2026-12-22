import { PasswordNudge } from "@/components/account/password-nudge";
import { HarmonyCard } from "@/components/dashboard/harmony-card";
import { HeroCard } from "@/components/dashboard/hero-card";
import { ReflectionCard } from "@/components/dashboard/reflection-card";
import { TonightCard } from "@/components/dashboard/tonight-card";
import { CoreSlot, TodayTrackers, TrackersWelcome } from "@/components/dashboard/today-trackers";
import { Lift, Rise } from "@/components/ui/motion";

export default function TodayPage() {
  return (
    <>
      <PasswordNudge />
      <TrackersWelcome />
      <div className="grid gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
          <Rise index={0}>
            <HeroCard />
          </Rise>
          <TodayTrackers />
        </div>
        <div className="flex flex-col gap-5 lg:gap-6">
          <CoreSlot id="core-planning">
            <Rise index={1}>
              <Lift>
                <TonightCard />
              </Lift>
            </Rise>
          </CoreSlot>
          <CoreSlot id="core-harmony">
            <Rise index={3}>
              <Lift>
                <HarmonyCard />
              </Lift>
            </Rise>
          </CoreSlot>
          <CoreSlot id="core-journal">
            <Rise index={5}>
              <Lift>
                <ReflectionCard />
              </Lift>
            </Rise>
          </CoreSlot>
        </div>
      </div>
    </>
  );
}
