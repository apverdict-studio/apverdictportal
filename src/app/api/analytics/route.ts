import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifySameOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

type MetricKind = "view" | "click";

interface DailyRow {
  day: string;
  kind: MetricKind;
  metric_key: string;
  hits: number;
}

// Lightweight in-memory fallback when Supabase analytics table is not yet created
const memStore = new Map<string, number>();

function todayIst(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function normalizeKey(kind: MetricKind, raw: string): string | null {
  const clean = raw.trim().slice(0, 120);
  if (!clean) return null;
  if (kind === "view") {
    if (!clean.startsWith("/") || clean.startsWith("/admin") || clean.startsWith("/api")) return null;
    return clean.split("?")[0].replace(/\/+$/, "") || "/";
  }
  if (!/^[a-z0-9:_-]{2,80}$/i.test(clean)) return null;
  return clean;
}

function getSupabaseRead() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function getSupabaseWrite() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function aggregate(rows: DailyRow[], storage: "supabase" | "memory", setupHint?: string) {
  const today = todayIst();
  let totalViews = 0;
  let todayViews = 0;
  let totalClicks = 0;
  let todayClicks = 0;
  const byDay = new Map<string, { day: string; views: number; clicks: number }>();
  const pages = new Map<string, number>();
  const clicks = new Map<string, number>();

  for (const r of rows) {
    const n = Number(r.hits) || 0;
    const d = byDay.get(r.day) ?? { day: r.day, views: 0, clicks: 0 };
    if (r.kind === "view") {
      totalViews += n;
      if (r.day === today) todayViews += n;
      d.views += n;
      pages.set(r.metric_key, (pages.get(r.metric_key) ?? 0) + n);
    } else if (r.kind === "click") {
      totalClicks += n;
      if (r.day === today) todayClicks += n;
      d.clicks += n;
      clicks.set(r.metric_key, (clicks.get(r.metric_key) ?? 0) + n);
    }
    byDay.set(r.day, d);
  }

  return {
    storage,
    setupHint: setupHint ?? null,
    today,
    totalViews,
    todayViews,
    totalClicks,
    todayClicks,
    daily: [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)).slice(-14),
    topPages: [...pages.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([key, hits]) => ({ key, hits })),
    topClicks: [...clicks.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([key, hits]) => ({ key, hits })),
  };
}

function memRows(): DailyRow[] {
  const out: DailyRow[] = [];
  for (const [compound, hits] of memStore.entries()) {
    const [day, kind, ...rest] = compound.split("|");
    out.push({ day, kind: kind as MetricKind, metric_key: rest.join("|"), hits });
  }
  return out;
}

// One row per (day, kind, page/click key), so the table grows by hundreds of rows a day. Read it in pages:
// a single request is capped (PostgREST max-rows, usually 1,000), and a capped read silently dropped older
// days from the all-time totals.
const PAGE_SIZE = 1000;
const MAX_PAGES = 200; // 200k rows

async function fetchAllRows(sb: NonNullable<ReturnType<typeof getSupabaseRead>>): Promise<DailyRow[] | null> {
  const rows: DailyRow[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const { data, error } = await sb
      .from("site_analytics_daily")
      .select("day, kind, metric_key, hits")
      .order("day", { ascending: false })
      .order("kind", { ascending: true })
      .order("metric_key", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error || !Array.isArray(data)) return page === 0 ? null : rows;
    rows.push(...(data as DailyRow[]));
    if (data.length < PAGE_SIZE) break;
  }
  return rows;
}

export async function GET() {
  const sb = getSupabaseRead();
  if (sb) {
    const data = await fetchAllRows(sb);
    if (data) {
      return NextResponse.json(aggregate(data, "supabase"), {
        headers: {
          "Cache-Control": "public, max-age=15, s-maxage=30, stale-while-revalidate=120",
        },
      });
    }
    return NextResponse.json(
      aggregate(
        memRows(),
        "memory",
        "Run supabase/add-site-analytics.sql in Supabase SQL Editor to persist visits & clicks across deploys."
      ),
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    aggregate(
      memRows(),
      "memory",
      "Connect Supabase & run supabase/add-site-analytics.sql for persistent cross-deploy analytics."
    ),
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`analytics:${ip}`, 120, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: true, throttled: true }, { status: 202 });
  }

  let body: { kind?: unknown; key?: unknown };
  try {
    body = (await req.json()) as { kind?: unknown; key?: unknown };
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const kind = body.kind === "view" || body.kind === "click" ? body.kind : null;
  const key = kind && typeof body.key === "string" ? normalizeKey(kind, body.key) : null;
  if (!kind || !key) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  // Record in memory immediately
  const memKey = `${todayIst()}|${kind}|${key}`;
  memStore.set(memKey, (memStore.get(memKey) ?? 0) + 1);

  // Persist atomically to Supabase if configured
  const sb = getSupabaseWrite();
  if (sb) {
    try {
      await sb.rpc("increment_site_metric", { p_kind: kind, p_key: key });
    } catch {
      // Fall back silently to memory counter
    }
  }

  return NextResponse.json({ ok: true });
}
