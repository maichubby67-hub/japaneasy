import { Star } from "lucide-react";
import type { CSSProperties } from "react";

export function Coin({ size }: { size?: string }) {
  return (
    <span
      aria-hidden
      className="coin"
      style={size ? ({ "--coin-size": size } as CSSProperties) : undefined}
    >
      <Star />
    </span>
  );
}
