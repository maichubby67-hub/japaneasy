import { APP_LOCALE, APP_TIME_ZONE } from "@/constants/app";

const dateTime = new Intl.DateTimeFormat(APP_LOCALE, {
  timeZone: APP_TIME_ZONE,
  dateStyle: "short",
  timeStyle: "short",
});

/** "20/12/2026, 23:59" in Vietnam time, whatever the server's time zone. */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}
