import { Users, WifiOff } from "lucide-react";
import { LIVE } from "@/constants/labels.vi";

interface Props {
  students: readonly { id: string }[];
  connected: readonly string[];
  isListening: boolean;
}

/** How many students are in the live class right now. */
export function OnlineCount({ students, connected, isListening }: Props) {
  return (
    <span className="flex shrink-0 items-center gap-2 text-lg">
      {!isListening && (
        <WifiOff
          aria-label={LIVE.reconnecting}
          size={20}
        />
      )}
      <Users
        aria-hidden
        size={20}
      />
      {LIVE.online(students.filter((s) => connected.includes(s.id)).length, students.length)}
    </span>
  );
}
