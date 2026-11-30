import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RACES_CACHE_TAG, upsertRacesBulk } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { safeText, verifyAdminPin, verifySameOrigin } from "@/lib/security";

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
});

const raceItemSchema = z.object({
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
});

const bulkSchema = z.object({
  pin: z.string().min(1).max(64),
  races: z.array(raceItemSchema).min(1).max(500),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifySameOrigin(req)) {
      return NextResponse.json(
        { error: "Cross-origin write blocked" },
        { status: 403 }
      );
    }

    const ip = getClientIp(req);
    const limit = checkRateLimit(`admin-bulk:${ip}`, 10, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many bulk import requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const rawText = await req.text();
    if (rawText.length > 2_000_000) {
      return NextResponse.json(
        { error: "Batch payload too large (max 2MB)" },
        { status: 413 }
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid CSV batch payload", details: parsed.error.flatten() },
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
