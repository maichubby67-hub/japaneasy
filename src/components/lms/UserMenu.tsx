"use client";

import { CircleUserRound, LogOut } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LMS } from "@/constants/labels.vi";
import type { NavLink } from "@/lib/nav";
import { signOut } from "@/lib/class-access";

/** RoleGate sends the user to the class link or the login page once the session is gone. */
export function SignOutButton() {
  return (
    <form action={signOut}>
      <button
        type="submit"
        aria-label={LMS.signOut}
        title={LMS.signOut}
        className="grid size-10 place-items-center rounded-full hover:bg-surface"
      >
        <LogOut
          size={18}
          aria-hidden
        />
      </button>
    </form>
  );
}

interface Props {
  links: readonly NavLink[];
  activeHref: string | null;
  displayName: string;
}

/** Avatar button + dropdown for phones and iPad portrait. Closes on Esc, outside tap or link tap. */
export function UserMenu({ links, activeHref, displayName }: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <button
        type="button"
        aria-label={open ? LMS.closeMenu : LMS.openMenu}
        title={open ? LMS.closeMenu : LMS.openMenu}
        aria-expanded={open}
        aria-haspopup="menu"
        className="pill h-12 w-12 justify-center bg-surface p-0"
        onClick={() => setOpen((v) => !v)}
      >
        <CircleUserRound aria-hidden />
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label={LMS.closeMenu}
            tabIndex={-1}
            className="fixed inset-0 z-40 cursor-default"
            onClick={close}
          />
          <div className="sticker pop absolute right-0 top-full z-50 mt-3 w-88 max-w-[calc(100vw-2rem)] space-y-3 p-4">
            <div className="font-bold">{displayName}</div>
            <nav
              aria-label={LMS.mainNav}
              className="flex flex-col gap-2 md:hidden"
            >
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={activeHref === l.href ? "page" : undefined}
                  className={`pill ${activeHref === l.href ? "bg-primary" : "bg-surface"}`}
                  onClick={close}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
            <form action={signOut}>
              <button
                type="submit"
                className="pill w-full justify-center bg-surface text-sm"
              >
                <LogOut
                  size={18}
                  aria-hidden
                />
                {LMS.signOut}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
