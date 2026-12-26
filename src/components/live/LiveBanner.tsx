"use client";

import { useQuery } from "@tanstack/react-query";
import { Radio } from "lucide-react";
import Link from "next/link";
import { LIVE } from "@/constants/labels.vi";
import { ROUTES } from "@/constants/routes";
import { openLiveQuery } from "@/lib/live-class";

/** The way into the live class from every student page; shown only while one is running. */
export function LiveBanner() {
  const { data: isOpen } = useQuery(openLiveQuery);
  if (!isOpen) return null;
  return (
    <section
      role="status"
      className="panel flex flex-wrap items-center justify-between gap-3 bg-[color:var(--pick)] px-5 py-3"
    >
      <p className="flex items-center gap-2 font-head text-xl font-bold">
        <Radio aria-hidden />
        {LIVE.running}
      </p>
      <Link
        href={ROUTES.live}
        className="pill bg-primary px-8 text-lg"
      >
        {LIVE.join}
      </Link>
    </section>
  );
}
