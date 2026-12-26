import { petalsFor, PETALS } from "@/domain/rewards";

/** A round petal with a notch, pointing up from the centre (0, 0). */
const PETAL =
  "M0 -1 C-5 -3.5 -11.4 -8 -10.8 -14 C-10.4 -19 -5.6 -22.4 -2.2 -20.2 Q-0.9 -19.2 0 -16.6 Q0.9 -19.2 2.2 -20.2 C5.6 -22.4 10.4 -19 10.8 -14 C11.4 -8 5 -3.5 0 -1 Z";
const BLUSH = "M0 -1 C-2.6 -4 -4.4 -7.6 -3.4 -10.2 C-2.6 -12.2 2.6 -12.2 3.4 -10.2 C4.4 -7.6 2.6 -4 0 -1 Z";
const TURN_DEGREES = 360 / PETALS;
/** Smaller than this, stamens would only be noise. */
const DETAIL_MIN_PX = 36;

interface Props {
  streakDays: number;
  /** Pixels. */
  size: number;
  className?: string;
}

/** Cherry blossom that gains a petal with every streak tier. Decoration: the number stands beside it. */
export function StreakFlower({ streakDays, size, className = "" }: Props) {
  const open = petalsFor(streakDays);
  const detailed = size >= DETAIL_MIN_PX;
  const petals = Array.from({ length: PETALS }, (_, i) => i);
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="-23 -23 46 46"
      className={`streak-flower ${className}`}
    >
      {petals.map((i) => (
        <g
          key={i}
          transform={`rotate(${i * TURN_DEGREES})`}
        >
          <path
            d={PETAL}
            className={i < open ? "on" : "off"}
          />
          {i < open && (
            <path
              d={BLUSH}
              className="blush"
            />
          )}
        </g>
      ))}
      {detailed &&
        petals.map((i) => (
          <g
            key={i}
            transform={`rotate(${(i + 0.5) * TURN_DEGREES})`}
          >
            <path
              d="M0 -3 V-7"
              className="stamen"
            />
            <circle
              cy="-7.6"
              r="1.1"
              className="heart"
            />
          </g>
        ))}
      <circle
        r={detailed ? 3 : 4}
        className="heart"
      />
    </svg>
  );
}
