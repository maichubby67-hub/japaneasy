import { RotateCcw } from "lucide-react";
import { REWARDS } from "@/constants/labels.vi";
import type { DayMark } from "@/domain/rewards";
import type { IsoDate } from "@/domain/types";

interface Props {
  day: IsoDate;
  mark: DayMark | null;
  today: IsoDate;
}

export function StudyDayCell({ day, mark, today }: Props) {
  return (
    <span
      className="study-day"
      data-mark={mark ?? undefined}
      aria-current={day === today ? "date" : undefined}
      title={mark ? REWARDS.marks[mark] : undefined}
    >
      {mark === "restored" ? (
        <RotateCcw
          aria-label={REWARDS.marks.restored}
          size={18}
        />
      ) : (
        Number(day.slice(-2))
      )}
    </span>
  );
}
