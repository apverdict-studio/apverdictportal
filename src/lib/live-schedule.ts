/**
 * Counting-day "live mode" windows (client- and server-safe).
 *
 * Inside a window: the server re-pulls the unofficial sources every LIVE_REFRESH_SECONDS (default 5 min)
 * and open browser tabs poll for new results every 30 s. Outside: once a day / every 2 min.
 * Add a window here for each future counting day.
 */
export const LIVE_WINDOWS: Array<{ start: string; end: string; labelEn: string; labelTe: string }> = [
  {
    // Panchayat Phase 3: polling 7 AM–1 PM, counting from 2 PM on 2 Dec; re-poll (if any) on 3 Dec.
    start: "2026-12-02T12:00:00+05:30",
    end: "2026-12-04T00:00:00+05:30",
    labelEn: "Panchayat Phase 3 counting",
    labelTe: "పంచాయతీ 3వ దశ లెక్కింపు",
  },
];

export function activeLiveWindow(now: number = Date.now()) {
  return LIVE_WINDOWS.find((w) => now >= Date.parse(w.start) && now < Date.parse(w.end)) ?? null;
}

/** Browser polling interval. */
export function clientPollMs(now: number = Date.now()): number {
  return activeLiveWindow(now) ? 30_000 : 120_000;
}
