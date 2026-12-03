import { NextRequest, NextResponse } from "next/server";
import { getGpFeed } from "@/lib/unofficial/gp-feed";

const CDN_HEADERS = {
  "Cache-Control": "public, s-maxage=18000, stale-while-revalidate=18000", // 5 h: elections are over
};

function parsePhase(raw: string | null): 0 | 1 | 2 | 3 {
  if (raw === "1") return 1;
  if (raw === "2") return 2;
  if (raw === "3") return 3;
  return 0;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const district = (searchParams.get("district") ?? "").trim().toLowerCase();
  const mandal = (searchParams.get("mandal") ?? "").trim().toLowerCase();
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const phase = parsePhase(searchParams.get("phase"));

  const feed = await getGpFeed();
  if (!feed) {
    return NextResponse.json(
      { updated: null, mandals: {}, villages: [], hits: [] },
      { status: 200, headers: { "Cache-Control": "public, s-maxage=30" } }
    );
  }

  // 1. Whole-state village search (Telugu + English across all 13,208 GPs, ranked by exactness)
  if (q.length >= 2) {
    const scored: Array<{ row: (typeof feed.rows)[number]; score: number }> = [];
    for (const row of feed.rows) {
      if (phase !== 0 && row.phase !== phase) continue;
      const vEn = row.villageEn.toLowerCase();
      const vTe = row.villageTe.toLowerCase();
      const mSlug = row.mandalSlug.toLowerCase();
      const wTe = row.winnerTe.toLowerCase();

      let score = 0;
      if (vEn === q || vTe === q) score = 100;
      else if (vEn.startsWith(q) || vTe.startsWith(q)) score = 70;
      else if (vEn.includes(q) || vTe.includes(q)) score = 50;
      else if (mSlug === q || mSlug.startsWith(q)) score = 35;
      else if (mSlug.includes(q)) score = 20;
      else if (wTe && wTe.includes(q)) score = 15;

      if (score > 0) scored.push({ row, score });
    }
    scored.sort((a, b) => b.score - a.score || a.row.villageEn.localeCompare(b.row.villageEn));
    const hits = scored.slice(0, 15).map((s) => s.row);
    return NextResponse.json({ updated: feed.updated, hits }, { headers: CDN_HEADERS });
  }

  // 2. All villages in one mandal
  if (mandal) {
    const list = feed.rowsByMandal.get(mandal) ?? [];
    const villages = (phase === 0 ? list : list.filter((r) => r.phase === phase)).sort((a, b) =>
      a.villageEn.localeCompare(b.villageEn)
    );
    return NextResponse.json({ updated: feed.updated, mandal, phase, villages }, { headers: CDN_HEADERS });
  }

  // 3a. Every mandal's tally statewide (public Sarpanch Insights cards: mandal + constituency rankings)
  if (searchParams.get("scope") === "mandals") {
    const mandals: Record<string, (typeof feed.byMandal)[string][0]> = {};
    for (const [mId, phases] of Object.entries(feed.byMandal)) {
      if (phases[phase].total > 0) mandals[mId] = phases[phase];
    }
    return NextResponse.json({ updated: feed.updated, phase, mandals }, { headers: CDN_HEADERS });
  }

  // 3. All mandal tallies in one district
  if (district) {
    // Match on each mandal's district, not its id prefix: Markapuram / Polavaram mandals keep their parent
    // district's id prefix ("prakasam-…") but are listed under their own district.
    const mandals: Record<string, (typeof feed.byMandal)[string][0]> = {};
    for (const [mId, phases] of Object.entries(feed.byMandal)) {
      if (feed.rowsByMandal.get(mId)?.[0]?.districtSlug === district) {
        mandals[mId] = phases[phase];
      }
    }
    return NextResponse.json({ updated: feed.updated, district, phase, mandals }, { headers: CDN_HEADERS });
  }

  // 4. Statewide + per-district summary
  const districts: Record<string, (typeof feed.byDistrict)[string][0]> = {};
  for (const [dSlug, phases] of Object.entries(feed.byDistrict)) {
    districts[dSlug] = phases[phase];
  }
  return NextResponse.json(
    { updated: feed.updated, phase, statewide: feed.statewide[phase], districts },
    { headers: CDN_HEADERS }
  );
}
