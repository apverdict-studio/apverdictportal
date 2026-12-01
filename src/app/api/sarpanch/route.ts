import { NextRequest, NextResponse } from "next/server";
import { getGpFeed } from "@/lib/unofficial/gp-feed";

const CDN_HEADERS = {
  "Cache-Control": "public, s-maxage=180, stale-while-revalidate=600",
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

  // 1. Whole-state village search (Telugu + English across all 13,208 GPs)
  if (q.length >= 2) {
    const hits = [];
    for (const row of feed.rows) {
      if (phase !== 0 && row.phase !== phase) continue;
      if (
        row.villageEn.toLowerCase().includes(q) ||
        row.villageTe.toLowerCase().includes(q) ||
        row.mandalSlug.toLowerCase().includes(q) ||
        (row.winnerTe && row.winnerTe.toLowerCase().includes(q))
      ) {
        hits.push(row);
        if (hits.length >= 15) break;
      }
    }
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

  // 3. All mandal tallies in one district
  if (district) {
    const prefix = `${district}-`;
    const mandals: Record<string, (typeof feed.byMandal)[string][0]> = {};
    for (const [mId, phases] of Object.entries(feed.byMandal)) {
      if (mId.startsWith(prefix)) {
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
