/**
 * Counting-day "live mode" windows (client- and server-safe).
 *
 * Inside a window: the server re-pulls the unofficial sources every LIVE_REFRESH_SECONDS (default 5 min)
 * and open browser tabs poll for new results every 30 s. Outside: every IDLE_REFRESH_MS (5 h).
 * Add a window here for each future counting day, e.g.
 *   { start: "2026-12-02T12:00:00+05:30", end: "2026-12-04T00:00:00+05:30",
 *     labelEn: "Panchayat Phase 3 counting", labelTe: "పంచాయతీ 3వ దశ లెక్కింపు" }
 */
export const LIVE_WINDOWS: Array<{ start: string; end: string; labelEn: string; labelTe: string }> = [
  // No counting scheduled: the 2026 panchayat elections are over (Phase 3 counted 2–3 Dec 2026).
];

/** Refresh interval between counting days: browser polling, server caches and page revalidation (5 h). */
export const IDLE_REFRESH_SECONDS = 5 * 60 * 60;
export const IDLE_REFRESH_MS = IDLE_REFRESH_SECONDS * 1000;

export function activeLiveWindow(now: number = Date.now()) {
  return LIVE_WINDOWS.find((w) => now >= Date.parse(w.start) && now < Date.parse(w.end)) ?? null;
}

/** Browser polling interval. */
export function clientPollMs(now: number = Date.now()): number {
  return activeLiveWindow(now) ? 30_000 : IDLE_REFRESH_MS;
}
