import { NextRequest, NextResponse } from "next/server";
import { verifyAdminPin, verifySameOrigin } from "@/lib/security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

/**
 * Admin-only: can our server reach the AP State Election Commission website?
 * sec.ap.gov.in refuses connections from outside India, so this route asks Vercel to run it in
 * Mumbai (bom1). It reports what the site serves and which links look like results, so the
 * village-level (gram panchayat) sarpanch import can be built against the official source.
 */
export const runtime = "nodejs";
export const preferredRegion = "bom1";
export const dynamic = "force-dynamic";

const ALLOWED_HOSTS = /(^|\.)ap\.gov\.in$/i;
const DEFAULT_URLS = ["https://sec.ap.gov.in/", "https://apsec.ap.gov.in/", "http://sec.ap.gov.in/"];

async function probe(url: string) {
  const started = Date.now();
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12_000);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: "follow",
      cache: "no-store",
      headers: { "User-Agent": "Mozilla/5.0 (ManaElectionResults results check)" },
    });
    const html = (await res.text()).slice(0, 400_000);
    const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim().slice(0, 120) ?? null;
    const links = Array.from(html.matchAll(/<a[^>]+href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi))
      .map((m) => ({ href: new URL(m[1], res.url).toString(), text: m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 100) }))
      .filter((l) => /result|sarpanch|panchayat|gram|\bgp\b|download|report|mptc|zptc|municipal|\.pdf|\.xls/i.test(`${l.href} ${l.text}`))
      .slice(0, 80);
    return { url, ok: res.ok, status: res.status, finalUrl: res.url, ms: Date.now() - started, title, bytes: html.length, resultLinks: links };
  } catch (e) {
    return { url, ok: false, status: 0, ms: Date.now() - started, error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) };
  } finally {
    clearTimeout(t);
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) return NextResponse.json({ error: "Cross-origin blocked" }, { status: 403 });
  if (!checkRateLimit(`sec-probe:${getClientIp(req)}`, 10, 10 * 60 * 1000).allowed) {
    return NextResponse.json({ error: "Too many checks — wait a few minutes." }, { status: 429 });
  }
  const body = (await req.json().catch(() => ({}))) as { pin?: string; url?: string };
  const pinRes = verifyAdminPin(String(body.pin ?? ""));
  if (!pinRes.ok) return NextResponse.json({ error: pinRes.error }, { status: pinRes.status });

  let urls = DEFAULT_URLS;
  if (body.url) {
    try {
      const u = new URL(body.url);
      if (!/^https?:$/.test(u.protocol) || !ALLOWED_HOSTS.test(u.hostname)) throw new Error("host");
      urls = [u.toString()];
    } catch {
      return NextResponse.json({ error: "Only *.ap.gov.in addresses can be checked." }, { status: 400 });
    }
  }
  const results = await Promise.all(urls.map(probe));
  return NextResponse.json({ region: process.env.VERCEL_REGION ?? "local", checkedAt: new Date().toISOString(), results });
}
