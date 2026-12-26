"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { CALENDAR_SYNC_INTERVAL_MS } from "@/constants/app";
import { PORTAL } from "@/constants/labels.vi";
import { formatTime } from "@/lib/format";
import { syncGoogleCalendar } from "@/lib/teacher-calendar";

/** Reads Google Calendar when the page opens and every few minutes, and says when it last did. */
export function GoogleCalendarStatus() {
  const queryClient = useQueryClient();
  const { data, isFetching, isError, dataUpdatedAt, refetch } = useQuery({
    queryKey: ["google-calendar"],
    queryFn: async () => {
      const result = await syncGoogleCalendar();
      if (result.status === "synced" && result.changed > 0) {
        void queryClient.invalidateQueries({ queryKey: ["calendar"] });
      }
      return result;
    },
    staleTime: CALENDAR_SYNC_INTERVAL_MS,
    refetchInterval: CALENDAR_SYNC_INTERVAL_MS,
    retry: false,
    // The calendar works without Google: say so here instead of replacing the page.
    throwOnError: false,
  });

  function statusText() {
    if (isFetching) return PORTAL.google.syncing;
    if (isError || !data) return PORTAL.google.failed;
    if (data.status === "not_connected") return PORTAL.google.notConnected;
    return PORTAL.google.syncedAt(formatTime(dataUpdatedAt));
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 text-sm text-muted">
      {data?.status === "synced" && data.skipped.length > 0 && (
        <details className="relative">
          <summary className="cursor-pointer">{PORTAL.google.skipped(data.skipped.length)}</summary>
          <ul className="panel absolute bottom-full right-0 z-10 max-h-60 w-64 overflow-y-auto p-3 text-ink">
            {data.skipped.map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ul>
        </details>
      )}
      <button
        type="button"
        title={PORTAL.google.refresh}
        disabled={isFetching}
        className="inline-flex min-h-8 items-center gap-1.5 hover:text-ink"
        onClick={() => void refetch()}
      >
        <RefreshCw
          aria-hidden
          size={14}
        />
        <span role="status">{statusText()}</span>
      </button>
    </div>
  );
}
