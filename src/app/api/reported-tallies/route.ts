import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { upsertReportedTally } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { safeText, verifyAdminPin, verifySameOrigin } from "@/lib/security";
import { describeZodError } from "@/lib/race-schema";
import { UNOFFICIAL_FEED_TAG } from "@/lib/unofficial/feed";

export const dynamic = "force-dynamic";

const PARTIES = ["TDP", "JSP", "BJP", "YSRCP", "INC", "CPM", "OTH"] as const;

const schema = z
  .object({
    pin: z.string().min(1).max(64),
    tally: z.object({
      electionType: z.literal("panchayat"),
      year: z.literal(2026),
      phase: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      polledOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      notified: z.number().int().min(1).max(20_000),
      won: z.record(z.enum(PARTIES), z.number().int().min(0).max(20_000)),
      sources: z
        .array(
          z.object({
            label: safeText(2, 80),
            url: z.string().trim().url().refine((u) => u.startsWith("https://"), "Source link must start with https://"),
          })
        )
        .min(1, "Add at least one source")
        .max(4),
      asOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
  })
  .superRefine((b, ctx) => {
    const counted = Object.values(b.tally.won).reduce((a, n) => a + n, 0);
    if (counted === 0) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter at least one party's wins.", path: ["tally", "won"] });
    if (counted > b.tally.notified) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Wins add up to ${counted}, more than the ${b.tally.notified} panchayats in this phase.`,
        path: ["tally", "won"],
      });
    }
  });

export async function POST(req: NextRequest) {
  try {
    if (!verifySameOrigin(req)) return NextResponse.json({ error: "Cross-origin write blocked" }, { status: 403 });
    const ip = getClientIp(req);
    if (!checkRateLimit(`admin-tally:${ip}`, 30, 10 * 60 * 1000).allowed) {
      return NextResponse.json({ error: "Too many requests. Please wait a few minutes." }, { status: 429 });
    }
    const raw = await req.text();
    if (raw.length > 16_000) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: `Not saved — ${describeZodError(parsed.error)}` }, { status: 400 });

    const pinRes = verifyAdminPin(parsed.data.pin);
    if (!pinRes.ok) {
      if (pinRes.status === 401 && !checkRateLimit(`admin-bad-pin:${ip}`, 5, 15 * 60 * 1000).allowed) {
        return NextResponse.json({ error: "Too many failed PIN attempts. Locked for 15 minutes." }, { status: 429 });
      }
      return NextResponse.json({ error: pinRes.error }, { status: pinRes.status });
    }

    const t = parsed.data.tally;
    const counted = Object.values(t.won).reduce((a, n) => a + n, 0);
    await upsertReportedTally({ ...t, counted });

    revalidateTag(UNOFFICIAL_FEED_TAG);
    revalidatePath("/");
    return NextResponse.json({ ok: true, counted, message: `Phase ${t.phase}: ${counted} sarpanch results published (unofficial).` });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Save failed" }, { status: 500 });
  }
}
