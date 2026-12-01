import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getAllDistricts, RACES_CACHE_TAG, upsertRacesBulk } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyAdminPin, verifySameOrigin } from "@/lib/security";
import { parseRaceCsv } from "@/lib/csv-races";
import { describeZodError, raceSchema } from "@/lib/race-schema";
import { UNOFFICIAL_FEED_TAG } from "@/lib/unofficial/feed";
import type { ElectionRace } from "@/types/election";

export const dynamic = "force-dynamic";

function isAllowedSyncUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    // SSRF Protection: block private/local IPs & metadata endpoints
    if (
      host === "localhost" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      host.endsWith(".internal") ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function parseRemoteCsvToRaces(csvText: string): { races: ElectionRace[]; errors: string[] } {
  const { races, errors } = parseRaceCsv(csvText, getAllDistricts(), { maxRows: 500 });
  // Same server-side validation as the Counting Room and the CSV upload.
  const valid: ElectionRace[] = [];
  for (const r of races) {
    const check = raceSchema.safeParse(r);
    if (check.success) valid.push(r);
    else errors.push(`${r.titleEn}: ${describeZodError(check.error)}`);
  }
  return { races: valid, errors };
}

async function runSyncFromUrl(sourceUrl: string) {
  if (!isAllowedSyncUrl(sourceUrl)) {
    throw new Error("Sync URL must be a valid public HTTPS URL.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(sourceUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "ManaElectionResultsSync/1.0 (+https://manaelectionresults.com)" },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Remote sheet returned HTTP ${res.status}`);
    }
    const text = await res.text();
    const { races, errors } = parseRemoteCsvToRaces(text);
    if (races.length === 0) {
      throw new Error(
        `No valid rows in the sheet.${errors.length ? ` First problems: ${errors.slice(0, 3).join(" | ")}` : ""}`
      );
    }
    const saved = { ...(await upsertRacesBulk(races)), skipped: errors.length, problems: errors.slice(0, 10) };
    revalidateTag(RACES_CACHE_TAG);
    revalidateTag("live-web-updates");
    revalidatePath("/");
    revalidatePath("/districts");
    return saved;
  } finally {
    clearTimeout(timeout);
  }
}

// Scheduled Vercel Cron trigger (uses CRON_SECRET header)
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Always refresh live RSS news feed cache
  revalidateTag("live-web-updates");

  const sheetUrl = process.env.LIVE_SHEET_CSV_URL?.trim();
  if (!sheetUrl) {
    return NextResponse.json({
      ok: true,
      mode: "rss-only",
      message: "Live web updates cache refreshed (set LIVE_SHEET_CSV_URL to auto-sync Google Sheet rows).",
    });
  }

  try {
    const saved = await runSyncFromUrl(sheetUrl);
    return NextResponse.json({
      ok: true,
      mode: "sheet-and-rss",
      syncedCount: saved.count,
      savedTo: saved.savedTo,
      skipped: saved.skipped,
      problems: saved.problems,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 }
    );
  }
}

// On-Demand Admin Sync (paste any published Google Sheet CSV URL and sync into Supabase in 1 click!)
export async function POST(req: NextRequest) {
  try {
    if (!verifySameOrigin(req)) {
      return NextResponse.json({ error: "Cross-origin blocked" }, { status: 403 });
    }
    const ip = getClientIp(req);
    const rl = checkRateLimit(`admin-sync:${ip}`, 10, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }

    const body = await req.json();
    const pin = String(body.pin ?? "");
    const pinRes = verifyAdminPin(pin);
    if (!pinRes.ok) {
      return NextResponse.json({ error: pinRes.error }, { status: pinRes.status });
    }

    const sourceUrl = String(body.url || process.env.LIVE_SHEET_CSV_URL || "").trim();
    if (!sourceUrl) {
      revalidateTag("live-web-updates");
      revalidateTag(UNOFFICIAL_FEED_TAG); // re-pull unofficial sources (Wikipedia, news feeds)
      revalidateTag(RACES_CACHE_TAG);
      revalidatePath("/");
      return NextResponse.json({
        ok: true,
        count: 0,
        message: "Refreshed: live news, unofficial results (Wikipedia + news sources) and page caches. New figures appear within a minute.",
      });
    }

    const saved = await runSyncFromUrl(sourceUrl);
    return NextResponse.json({
      ok: true,
      count: saved.count,
      savedTo: saved.savedTo,
      skipped: saved.skipped,
      problems: saved.problems,
      message: `Synced ${saved.count} result(s) into ${saved.savedTo === "supabase" ? "Supabase" : "Local DB"}.${
        saved.skipped ? ` Skipped ${saved.skipped} invalid row(s): ${saved.problems.slice(0, 3).join(" | ")}` : ""
      }`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 400 }
    );
  }
}
