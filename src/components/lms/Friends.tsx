"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import {
  DEFAULT_FRIEND_SCENE,
  FRIEND_SCENES,
  FRIEND_SIZES,
  FRIENDS_DIR,
  type FriendName,
  type FriendScene,
} from "@/constants/friends";
import { withBasePath } from "@/lib/base-path";
import { navState, type NavLink } from "@/lib/nav";
import { useShowsFriends } from "@/lib/palette-store";

/** One cut-out, decoration only; the class sets its size and motion. */
export function FriendImage({ name, className }: { name: FriendName; className?: string }) {
  const [width, height] = FRIEND_SIZES[name];
  return (
    <Image
      src={withBasePath(`${FRIENDS_DIR}/${name}.webp`)}
      alt=""
      width={width}
      height={height}
      draggable={false}
      className={className}
    />
  );
}

/**
 * Decoration of the signed-in pages: a strip where the background shows, with
 * the section's Sylvanian friends standing on the edge of the card below it
 * ("top") or on the grass ("bottom"). Never overlaps content or takes clicks.
 * Only in the palette of their house.
 */
export function Friends({ edge, links }: { edge: keyof FriendScene; links: readonly NavLink[] }) {
  const { active } = navState(links, usePathname());
  const showsFriends = useShowsFriends();
  if (!showsFriends) return null;

  const scene = (active && FRIEND_SCENES[active.href]) ?? DEFAULT_FRIEND_SCENE;
  return (
    <div
      aria-hidden
      className="friends"
      data-edge={edge}
    >
      {scene[edge].map(({ name, left, motion, scale = 1, wideOnly }, i) => (
        <span
          key={name}
          className={`friend ${wideOnly ? "max-md:hidden" : ""}`}
          data-motion={motion}
          style={{ "--left": `${left}%`, "--scale": scale, "--order": i } as CSSProperties}
        >
          <FriendImage name={name} />
        </span>
      ))}
    </div>
  );
}
