import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RACES_CACHE_TAG, upsertRacesBulk } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyAdminPin, verifySameOrigin } from "@/lib/security";
import { describeZodError, raceSchema } from "@/lib/race-schema";

export const dynamic = "force-dynamic";

const bulkSchema = z.object({
  pin: z.string().min(1).max(64),
  races: z.array(raceSchema).min(1).max(500),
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

    // Authenticate ADMIN_PIN BEFORE parsing up to 2MB of race rows (fail-closed)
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

    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: `Batch not saved — ${describeZodError(parsed.error)}` },
        { status: 400 }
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
