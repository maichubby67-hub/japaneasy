"use client";

import { Snowflake } from "lucide-react";
import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { LMS } from "@/constants/labels.vi";
import { BIKE_BUNNY, SNOWFLAKES } from "@/constants/loading";
import { withBasePath } from "@/lib/base-path";
import { loadingElapsed, markLoadingEnd } from "@/lib/loading-clock";

function SantaHat() {
  return (
    <svg
      viewBox="0 0 80 62"
      className="loading-hat"
      stroke="var(--ink)"
      strokeWidth="3.5"
      strokeLinejoin="round"
    >
      <path
        d="M10 46C8 16 24 3 40 4c17 1 26 14 31 29l-13-7 8 20Z"
        fill="var(--santa)"
      />
      <rect
        x="3"
        y="42"
        width="68"
        height="16"
        rx="8"
        fill="var(--snow)"
      />
      <circle
        cx="70"
        cy="33"
        r="8"
        fill="var(--snow)"
      />
    </svg>
  );
}

/** Loading screen: a bunny cycles along the progress bar. `compact` leaves out the tiles, for part of a page. */
export function Loading({ compact = false }: { compact?: boolean }) {
  const [elapsed] = useState(loadingElapsed);
  useEffect(() => markLoadingEnd, []);

  return (
    <div
      role="status"
      className="loading sticker"
      data-compact={compact || undefined}
      style={{ "--elapsed": elapsed } as CSSProperties}
    >
      {SNOWFLAKES.map(({ left, fall, phase, size }) => (
        <Snowflake
          key={left}
          aria-hidden
          size={size}
          className="loading-snow"
          style={{ "--left": `${left}%`, "--fall": `${fall}s`, "--phase": phase } as CSSProperties}
        />
      ))}
      {!compact && (
        <div
          aria-hidden
          lang="ja"
          className="loading-tiles"
        >
          {LMS.loadingTiles.map((char, i) => (
            <span
              key={char}
              className="loading-tile"
              style={{ "--order": i } as CSSProperties}
            >
              <SantaHat />
              <span className="loading-tile-face">{char}</span>
            </span>
          ))}
        </div>
      )}
      <p className="loading-text font-head">{LMS.loading}</p>
      <div
        aria-hidden
        className="loading-road"
      >
        <div className="loading-bar">
          <div className="loading-fill" />
        </div>
        <div className="loading-ride">
          <div className="loading-rider">
            <span
              className="loading-wheel"
              data-wheel="front"
            />
            <span
              className="loading-wheel"
              data-wheel="rear"
            />
            <Image
              src={withBasePath(BIKE_BUNNY.src)}
              alt=""
              width={BIKE_BUNNY.width}
              height={BIKE_BUNNY.height}
              loading="eager"
              fetchPriority="high"
              draggable={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
