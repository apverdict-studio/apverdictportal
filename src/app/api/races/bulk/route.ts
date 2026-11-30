import crypto from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RACES_CACHE_TAG, upsertRacesBulk } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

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
});

const raceItemSchema = z.object({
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
});

const bulkSchema = z.object({
  pin: z.string().min(1),
  races: z.array(raceItemSchema).min(1).max(500),
});

function safePinMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`admin-bulk:${ip}`, 10, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many bulk import requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid CSV batch payload", details: parsed.error.flatten() },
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

    const now = new Date().toISOString();
    const result = await upsertRacesBulk(
      parsed.data.races.map((r) => ({ ...r, updatedAt: now }))
    );

    revalidateTag(RACES_CACHE_TAG);
    revalidatePath("/");
    revalidatePath("/districts");
    for (const slug of result.slugs.slice(0, 50)) {
      revalidatePath(`/result/${slug}`);
    }

    return NextResponse.json({
      ok: true,
      savedTo: result.savedTo,
      count: result.count,
      slugs: result.slugs,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bulk import failed" },
      { status: 500 }
    );
  }
}
