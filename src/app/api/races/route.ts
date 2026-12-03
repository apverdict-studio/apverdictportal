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
import { verifyAdminPin, verifySameOrigin } from "@/lib/security";
import { describeZodError, raceSchema } from "@/lib/race-schema";
import type { ElectionType } from "@/types/election";

export const dynamic = "force-dynamic";

const upsertSchema = z.object({
  pin: z.string().min(1).max(64),
  race: raceSchema,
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
          "public, max-age=18000, s-maxage=18000, stale-while-revalidate=18000" /* 5 h: elections are over */,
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

    // Authenticate ADMIN_PIN BEFORE running full schema validation (fail-closed, zero schema leak)
    const rawPin =
      body && typeof body === "object" && typeof (body as { pin?: unknown }).pin === "string"
        ? (body as { pin: string }).pin
        : "";
    const pinRes = verifyAdminPin(rawPin);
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

    const parsed = upsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: `Not saved — ${describeZodError(parsed.error)}` },
        { status: 400 }
      );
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
