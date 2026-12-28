"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { LMS } from "@/constants/labels.vi";
import {
  BIKE_BUNNY,
  FLOATING_CHARS,
  GUEST_RIDERS,
  TILE_EMOJI,
  TILE_EMOJI_SIZE,
  type GuestRider,
} from "@/constants/loading";
import { withBasePath } from "@/lib/base-path";
import { currentRide, markLoadingEnd } from "@/lib/loading-clock";
import { useShowsFriends } from "@/lib/palette-store";

function BikeBunny() {
  return (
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
  );
}

function Guest({ rider }: { rider: GuestRider }) {
  return (
    <div
      className="loading-guest"
      style={{ "--scale": rider.scale } as CSSProperties}
    >
      <Image
        src={withBasePath(rider.src)}
        alt=""
        width={rider.width}
        height={rider.height}
        loading="eager"
        draggable={false}
      />
    </div>
  );
}

/** Loading screen: a progress bar, with a character travelling along it in the palette of the friends. `compact` leaves out the tiles, for part of a page. */
export function Loading({ compact = false }: { compact?: boolean }) {
  const [{ elapsed, guest }] = useState(currentRide);
  const showsRider = useShowsFriends();
  useEffect(() => markLoadingEnd, []);

  return (
    <div
      role="status"
      className="loading sticker"
      data-compact={compact || undefined}
      style={{ "--elapsed": elapsed } as CSSProperties}
    >
      {FLOATING_CHARS.map(({ char, left, fall, phase, size }) => (
        <span
          key={char}
          aria-hidden
          lang="ja"
          className="loading-char"
          style={
            { "--left": `${left}%`, "--fall": `${fall}s`, "--phase": phase, "--size": `${size}px` } as CSSProperties
          }
        >
          {char}
        </span>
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
              <Image
                src={withBasePath(TILE_EMOJI[i])}
                alt=""
                width={TILE_EMOJI_SIZE}
                height={TILE_EMOJI_SIZE}
                loading="eager"
                className="loading-emoji"
              />
              <span className="loading-tile-face">{char}</span>
            </span>
          ))}
        </div>
      )}
      <p className="loading-text font-head">{LMS.loading}</p>
      <div
        aria-hidden
        className="loading-road"
        data-rider={showsRider || undefined}
      >
        <div className="loading-bar">
          <div className="loading-fill" />
        </div>
        {showsRider && (
          <div className="loading-ride">
            {guest === null ? <BikeBunny /> : <Guest rider={GUEST_RIDERS[guest]} />}
          </div>
        )}
      </div>
    </div>
  );
}
