import crypto from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAllDistricts,
  getAllRaces,
  getDbMode,
  getLiveBulletins,
  getStatewideTallies,
  RACES_CACHE_TAG,
  upsertRace,
} from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { ElectionType } from "@/types/election";

export const dynamic = "force-dynamic";

const candidateSchema = z.object({
  id: z.string().min(1),
  nameEn: z.string().min(1),
  nameTe: z.string().min(1),
  party: z.enum(["TDP", "YSRCP", "JSP", "BJP", "INC", "CPM", "IND", "OTH"]),
  votes: z.number().int().min(0),
  voteShare: z.number().min(0).max(100),
  isWinner: z.boolean().optional(),
  isLeading: z.boolean().optional(),
  noteEn: z.string().optional(),
  noteTe: z.string().optional(),
});

const upsertSchema = z.object({
  pin: z.string().min(1),
  race: z.object({
    id: z.string().min(1),
    slug: z
      .string()
      .min(2)
      .regex(/^[a-z0-9-]+$/),
    type: z.enum(["panchayat", "municipal", "mptc_zptc", "assembly", "loksabha"]),
    year: z.number().int().min(2009).max(2035),
    titleEn: z.string().min(2),
    titleTe: z.string().min(2),
    subtitleEn: z.string().min(2),
    subtitleTe: z.string().min(2),
    districtSlug: z.string().min(1),
    districtEn: z.string().min(1),
    districtTe: z.string().min(1),
    mandalEn: z.string().optional(),
    mandalTe: z.string().optional(),
    villageEn: z.string().optional(),
    villageTe: z.string().optional(),
    totalVoters: z.number().int().min(1),
    votesPolled: z.number().int().min(0),
    turnout: z.number().min(0).max(100),
    status: z.enum(["declared", "leading", "counting", "unopposed", "upcoming"]),
    roundsCounted: z.number().int().min(0).optional(),
    totalRounds: z.number().int().min(1).optional(),
    isSampleData: z.boolean().optional(),
    candidates: z.array(candidateSchema).min(1),
    highlightsEn: z.array(z.string()).optional(),
    highlightsTe: z.array(z.string()).optional(),
  }),
});

function safePinMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") as ElectionType | null;
  const district = searchParams.get("district") ?? undefined;
  const q = searchParams.get("q") ?? undefined;

  const races = await getAllRaces({
    type: type || undefined,
    districtSlug: district,
    query: q,
  });

  return NextResponse.json(
    {
      dbMode: getDbMode(),
      races,
      tallies: getStatewideTallies(),
      districts: getAllDistricts(),
      bulletins: getLiveBulletins(),
    },
    {
      headers: {
        // CDN edge cache for 30s + serve stale up to 5 min while refreshing in background
        "Cache-Control": "public, max-age=15, s-maxage=30, stale-while-revalidate=300",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`admin-post:${ip}`, 15, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many admin requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = upsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const expectedPin = process.env.ADMIN_PIN || "2026";
    if (!safePinMatch(parsed.data.pin, expectedPin)) {
      return NextResponse.json(
        { error: "Invalid Counting Room PIN" },
        { status: 401 }
      );
    }

    const result = await upsertRace({
      ...parsed.data.race,
      updatedAt: new Date().toISOString(),
    });

    // Immediately bust ISR & Edge caches so 100K users see the new count within seconds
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
