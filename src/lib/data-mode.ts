/**
 * Server-only switch for seeded / illustrative election data.
 *
 * The repo ships hand-written demo records for 2026 Panchayat, Municipal and
 * MPTC/ZPTC races (and 2021 local-body archives). They are NOT real results and
 * must never be shown to the public as if they were.
 *
 *   SHOW_SAMPLE_DATA=true   → show demo data (with a visible "SAMPLE" banner)
 *   SHOW_SAMPLE_DATA=false  → never show demo data
 *   unset                   → on in `next dev`, OFF everywhere else (incl. Vercel)
 */
export function isSampleMode(): boolean {
  const flag = process.env.SHOW_SAMPLE_DATA?.trim().toLowerCase();
  if (flag === "true" || flag === "1") return true;
  if (flag === "false" || flag === "0") return false;
  return process.env.NODE_ENV === "development";
}

/** Local-body elections whose seeded records are illustrative only. */
export const LOCAL_BODY_TYPES = new Set(["panchayat", "municipal", "mptc_zptc"]);
