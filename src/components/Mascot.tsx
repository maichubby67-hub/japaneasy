import { Rabbit } from "lucide-react";
import { L } from "@/constants/labels.vi";

export type MascotPose = "wave" | "thumbsUp" | "peek" | "comfort" | "celebrate";

/**
 * Single entry point for illustrations. The owner will place Usagi files in
 * public/illustrations/; until then this renders a placeholder sticker.
 */
export function Mascot({
  pose,
  size = 96,
  className = "",
}: {
  pose: MascotPose;
  size?: number;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={L.mascotAlt(pose)}
      title={L.mascotAlt(pose)}
      className={`flex shrink-0 flex-col items-center justify-center rounded-full border-[3px] border-dashed border-ink bg-stripe ${className}`}
      style={{ width: size, height: size }}
    >
      <Rabbit
        aria-hidden
        size={size * 0.45}
        strokeWidth={2.2}
      />
      {size >= 80 && (
        <span className="text-[11px] font-bold leading-tight">
          {L.mascotPlaceholder}
        </span>
      )}
    </div>
  );
}
