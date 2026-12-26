"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

export type LiveAudience = "room" | "teacher";
export interface LiveMessage {
  event: string;
  payload: unknown;
}

/**
 * Listens to one private channel of a live class. `onReady` runs on every
 * (re)connection, to read what was missed meanwhile. Returns whether messages
 * are arriving; while they are not, the pages ask the server more often.
 */
export function useLiveChannel(
  sessionId: string | undefined,
  audience: LiveAudience,
  onMessage: (message: LiveMessage) => void,
  onReady: () => void,
): boolean {
  const [connectedTo, setConnectedTo] = useState<string | null>(null);
  const handleMessage = useEffectEvent(onMessage);
  const handleReady = useEffectEvent(onReady);

  useEffect(() => {
    if (!sessionId) return;
    const supabase = getSupabase();
    const topic = `live:${sessionId}:${audience}`;
    const channel = supabase
      .channel(topic, { config: { private: true } })
      .on("broadcast", { event: "*" }, ({ event, payload }) => handleMessage({ event, payload }))
      .subscribe((status) => {
        setConnectedTo(status === "SUBSCRIBED" ? topic : null);
        if (status === "SUBSCRIBED") handleReady();
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [sessionId, audience]);

  return sessionId !== undefined && connectedTo === `live:${sessionId}:${audience}`;
}
