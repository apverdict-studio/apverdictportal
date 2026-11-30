import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getAllDistricts, RACES_CACHE_TAG, upsertRacesBulk } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyAdminPin, verifySameOrigin } from "@/lib/security";
import type {
  ElectionRace,
  ElectionType,
  PartyCode,
  ResultStatus,
} from "@/types/election";

export const dynamic = "force-dynamic";

const VALID_TYPES: ElectionType[] = [
  "panchayat",
  "municipal",
  "mptc_zptc",
  "assembly",
  "loksabha",
];
const VALID_STATUS: ResultStatus[] = [
  "declared",
  "leading",
  "counting",
  "unopposed",
  "upcoming",
];
const VALID_PARTIES: PartyCode[] = [
  "TDP",
  "YSRCP",
  "JSP",
  "BJP",
  "INC",
  "CPM",
  "IND",
  "OTH",
];

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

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

function parseRemoteCsvToRaces(csvText: string): ElectionRace[] {
  const districts = getAllDistricts();
  const clean = csvText.replace(/^\uFEFF/, "");
  const lines = clean
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => headers.indexOf(name);
  const races: ElectionRace[] = [];
  const now = new Date().toISOString();

  for (let r = 1; r < Math.min(lines.length, 501); r++) {
    const cols = parseCsvLine(lines[r]);
    const get = (name: string) => {
      const i = idx(name);
      return i >= 0 ? (cols[i] ?? "").trim() : "";
    };

    const rawDist = get("district").toLowerCase();
    const dist = districts.find(
      (d) =>
        d.slug === rawDist ||
        d.nameEn.toLowerCase() === rawDist ||
        d.nameTe === get("district")
    );
    const titleEn = get("title_en");
    if (!dist || !titleEn) continue;

    const rawType = get("type").toLowerCase() as ElectionType;
    const type: ElectionType = VALID_TYPES.includes(rawType)
      ? rawType
      : "panchayat";
    const year = Number(get("year")) || 2026;
    const titleTe = get("title_te") || titleEn;
    const mandalEn = get("mandal_en") || undefined;
    const mandalTe = get("mandal_te") || mandalEn;
    const rawStatus = get("status").toLowerCase() as ResultStatus;
    const status: ResultStatus = VALID_STATUS.includes(rawStatus)
      ? rawStatus
      : "declared";

    const candsRaw = [1, 2, 3]
      .map((n) => {
        const nameEn = get(`c${n}_name_en`);
        const nameTe = get(`c${n}_name_te`) || nameEn;
        const pRaw = get(`c${n}_party`).toUpperCase() as PartyCode;
        const party: PartyCode = VALID_PARTIES.includes(pRaw) ? pRaw : "IND";
        const votes = Math.max(0, Number(get(`c${n}_votes`)) || 0);
        return { nameEn, nameTe, party, votes };
      })
      .filter((c) => c.nameEn.length > 0);

    if (candsRaw.length === 0) continue;

    const votesPolled = candsRaw.reduce((acc, c) => acc + c.votes, 0);
    const totalVoters = Math.max(
      Number(get("total_voters")) || votesPolled,
      votesPolled,
      1
    );
    const turnout = Number(
      Math.min(100, (votesPolled / totalVoters) * 100).toFixed(2)
    );

    const candidates = [...candsRaw]
      .sort((a, b) => b.votes - a.votes)
      .map((c, i) => ({
        id: `cand-${i + 1}`,
        nameEn: c.nameEn,
        nameTe: c.nameTe,
        party: c.party,
        votes: c.votes,
        voteShare:
          votesPolled > 0
            ? Number(((c.votes / votesPolled) * 100).toFixed(2))
            : 0,
        isWinner: status === "declared" && i === 0,
        isLeading: status === "leading" && i === 0,
      }));

    const slug = slugify(`${titleEn}-${year}`);
    races.push({
      id: `race-${slug}`,
      slug,
      type,
      year,
      titleEn,
      titleTe,
      subtitleEn: `${mandalEn ? `${mandalEn} Mandal · ` : ""}${dist.nameEn} District`,
      subtitleTe: `${mandalTe ? `${mandalTe} మండలం · ` : ""}${dist.nameTe} జిల్లా`,
      districtSlug: dist.slug,
      districtEn: dist.nameEn,
      districtTe: dist.nameTe,
      mandalEn,
      mandalTe,
      villageEn: type === "panchayat" ? titleEn : undefined,
      villageTe: type === "panchayat" ? titleTe : undefined,
      totalVoters,
      votesPolled,
      turnout,
      status,
      isSampleData: false,
      updatedAt: now,
      candidates,
    });
  }

  return races;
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
      headers: { "User-Agent": "APVerdictSync/1.0 (+https://apverdict.com)" },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Remote sheet returned HTTP ${res.status}`);
    }
    const text = await res.text();
    const races = parseRemoteCsvToRaces(text);
    if (races.length === 0) {
      throw new Error("No valid election rows found in CSV feed.");
    }
    const saved = await upsertRacesBulk(races);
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
      revalidateTag(RACES_CACHE_TAG);
      revalidatePath("/");
      return NextResponse.json({
        ok: true,
        count: 0,
        message: "Live news feed and page caches refreshed!",
      });
    }

    const saved = await runSyncFromUrl(sourceUrl);
    return NextResponse.json({
      ok: true,
      count: saved.count,
      savedTo: saved.savedTo,
      message: `Synced ${saved.count} live village/constituency results into ${saved.savedTo === "supabase" ? "Supabase" : "Local DB"}!`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 400 }
    );
  }
}
