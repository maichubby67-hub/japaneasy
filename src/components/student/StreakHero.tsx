import { REWARDS } from "@/constants/labels.vi";
import { StreakFlower } from "./StreakFlower";

/** The flower with the number of days, at the top of every streak dialog. */
export function StreakHero({ streakDays, bloom = false }: { streakDays: number; bloom?: boolean }) {
  return (
    <div className="flex items-center justify-center gap-4">
      <StreakFlower
        streakDays={streakDays}
        size={84}
        className={bloom ? "bloom" : ""}
      />
      <strong className="text-6xl leading-none">{streakDays}</strong>
      <StreakUnit />
    </div>
  );
}

export function StreakUnit() {
  return (
    <span className="text-left text-lg font-semibold leading-tight">
      {REWARDS.streakUnit.map((word) => (
        <span
          key={word}
          className="block"
        >
          {word}
        </span>
      ))}
    </span>
  );
}
