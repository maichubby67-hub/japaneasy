import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GUEST_RIDERS, LOADING_RESUME_MS } from "@/constants/loading";

let now = 0;

beforeEach(() => {
  now = 100;
  vi.resetModules();
  const store = new Map<string, string>();
  vi.stubGlobal("window", {});
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

it("keeps the bunny and the elapsed time while loading screens follow each other", async () => {
  const { currentRide, markLoadingEnd } = await import("./loading-clock");
  expect(currentRide()).toEqual({ elapsed: 0, guest: null });
  now += 700;
  markLoadingEnd();
  now += LOADING_RESUME_MS / 2;
  expect(currentRide()).toEqual({ elapsed: 700 + LOADING_RESUME_MS / 2, guest: null });
});

it("lets the guests and the bunny take turns, one per wait", async () => {
  const { currentRide, markLoadingEnd } = await import("./loading-clock");
  currentRide();
  const seen = Array.from({ length: GUEST_RIDERS.length + 2 }, () => {
    markLoadingEnd();
    now += LOADING_RESUME_MS + 1;
    const ride = currentRide();
    expect(currentRide()).toEqual(ride);
    return ride.guest;
  });
  expect(seen).toEqual([...GUEST_RIDERS.keys(), null, 0]);
});
