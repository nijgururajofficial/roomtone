import { PasswordNudge } from "@/components/account/password-nudge";
import { CategoryCard } from "@/components/dashboard/category-card";
import { HarmonyCard } from "@/components/dashboard/harmony-card";
import { HeroCard } from "@/components/dashboard/hero-card";
import { ReflectionCard } from "@/components/dashboard/reflection-card";
import { TonightCard } from "@/components/dashboard/tonight-card";
import { Lift, Rise } from "@/components/ui/motion";

const CATEGORY_ORDER = ["guitar", "code", "reading", "life"] as const;

export default function TodayPage() {
  return (
    <>
      <PasswordNudge />
      <div className="grid gap-5 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
          <Rise index={0}>
            <HeroCard />
          </Rise>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1680px]:grid-cols-4">
            {CATEGORY_ORDER.map((category, i) => (
              <Rise key={category} index={2 + i} className="min-w-0">
                <Lift tap>
                  <CategoryCard category={category} />
                </Lift>
              </Rise>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-5 lg:gap-6">
          <Rise index={1}>
            <Lift>
              <TonightCard />
            </Lift>
          </Rise>
          <Rise index={3}>
            <Lift>
              <HarmonyCard />
            </Lift>
          </Rise>
          <Rise index={5}>
            <Lift>
              <ReflectionCard />
            </Lift>
          </Rise>
        </div>
      </div>
    </>
  );
}
