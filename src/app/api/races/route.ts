import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAllDistricts,
  getAllRaces,
  getLiveBulletins,
  getStatewideTallies,
  RACES_CACHE_TAG,
  upsertRace,
} from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { safeText, verifyAdminPin, verifySameOrigin } from "@/lib/security";
import type { ElectionType } from "@/types/election";

export const dynamic = "force-dynamic";

const candidateSchema = z.object({
  id: z.string().min(1).max(64),
  nameEn: safeText(1, 120),
  nameTe: safeText(1, 120),
  party: z.enum(["TDP", "YSRCP", "JSP", "BJP", "INC", "CPM", "IND", "OTH"]),
  votes: z.number().int().min(0).max(50_000_000),
  voteShare: z.number().min(0).max(100),
  isWinner: z.boolean().optional(),
  isLeading: z.boolean().optional(),
  noteEn: safeText(1, 200).optional(),
  noteTe: safeText(1, 200).optional(),
});

const upsertSchema = z.object({
  pin: z.string().min(1).max(64),
  race: z.object({
    id: z.string().min(1).max(100),
    slug: z
      .string()
      .min(2)
      .max(96)
      .regex(/^[a-z0-9-]+$/),
    type: z.enum(["panchayat", "municipal", "mptc_zptc", "assembly", "loksabha"]),
    year: z.number().int().min(2009).max(2035),
    phase: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    titleEn: safeText(2, 140),
    titleTe: safeText(2, 140),
    subtitleEn: safeText(2, 180),
    subtitleTe: safeText(2, 180),
    districtSlug: z
      .string()
      .min(1)
      .max(60)
      .regex(/^[a-z0-9-]+$/),
    districtEn: safeText(1, 80),
    districtTe: safeText(1, 80),
    mandalEn: safeText(1, 80).optional(),
    mandalTe: safeText(1, 80).optional(),
    villageEn: safeText(1, 120).optional(),
    villageTe: safeText(1, 120).optional(),
    totalVoters: z.number().int().min(1).max(50_000_000),
    votesPolled: z.number().int().min(0).max(50_000_000),
    turnout: z.number().min(0).max(100),
    status: z.enum(["declared", "leading", "counting", "unopposed", "upcoming"]),
    roundsCounted: z.number().int().min(0).max(200).optional(),
    totalRounds: z.number().int().min(1).max(200).optional(),
    isSampleData: z.boolean().optional(),
    candidates: z.array(candidateSchema).min(1).max(25),
    highlightsEn: z.array(safeText(1, 240)).max(6).optional(),
    highlightsTe: z.array(safeText(1, 240)).max(6).optional(),
  }),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") as ElectionType | null;
  const district = searchParams.get("district") ?? undefined;
  const q = (searchParams.get("q") ?? "").slice(0, 80) || undefined;
  const yearRaw = Number(searchParams.get("year"));
  const year = Number.isInteger(yearRaw) && yearRaw >= 2000 && yearRaw <= 2100 ? yearRaw : undefined;

  const [races, allRaces] = await Promise.all([
    getAllRaces({ type: type || undefined, year, districtSlug: district, query: q }),
    getAllRaces(),
  ]);

  return NextResponse.json(
    {
      races,
      tallies: getStatewideTallies(allRaces),
      districts: getAllDistricts(),
      bulletins: getLiveBulletins(allRaces),
    },
    {
      headers: {
        "Cache-Control":
          "public, max-age=15, s-maxage=30, stale-while-revalidate=300",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    if (!verifySameOrigin(req)) {
      return NextResponse.json(
        { error: "Cross-origin write blocked" },
        { status: 403 }
      );
    }

    const ip = getClientIp(req);
    const failCheck = checkRateLimit(`admin-pin-fail-check:${ip}`, 30, 10 * 60 * 1000);
    if (!failCheck.allowed) {
      return NextResponse.json(
        { error: "Too many admin requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const rawText = await req.text();
    if (rawText.length > 64_000) {
      return NextResponse.json(
        { error: "Payload too large" },
        { status: 413 }
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const parsed = upsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const pinRes = verifyAdminPin(parsed.data.pin);
    if (!pinRes.ok) {
      if (pinRes.status === 401) {
        const lock = checkRateLimit(`admin-bad-pin:${ip}`, 5, 15 * 60 * 1000);
        if (!lock.allowed) {
          return NextResponse.json(
            { error: "Too many failed PIN attempts. Locked for 15 minutes." },
            { status: 429 }
          );
        }
      }
      return NextResponse.json({ error: pinRes.error }, { status: pinRes.status });
    }

    const result = await upsertRace({
      ...parsed.data.race,
      updatedAt: new Date().toISOString(),
    });

    revalidateTag(RACES_CACHE_TAG);
    revalidatePath("/");
    revalidatePath(`/result/${result.race.slug}`);
    revalidatePath(`/districts/${result.race.districtSlug}`);

    return NextResponse.json({
      ok: true,
      savedTo: result.savedTo,
      race: result.race,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save race" },
      { status: 500 }
    );
  }
}
