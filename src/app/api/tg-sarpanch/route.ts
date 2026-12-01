import { NextRequest, NextResponse } from "next/server";
import { getTgGpSummaryBundle, queryTgGpRows } from "@/lib/tg-gp";

export const runtime = "nodejs";

/**
 * Edge-cached Telangana 2025 Gram Panchayat Sarpanch search & drill-down API
 * across all 12,727 GPs · 563 Mandals · 31 Rural Districts.
 *
 * GET /api/tg-sarpanch?phase=0|1|2|3&district=slug&mandal=name&party=INC&unopposed=1&q=text
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const phaseRaw = Number(searchParams.get("phase") ?? "0");
  const phase = (phaseRaw === 1 || phaseRaw === 2 || phaseRaw === 3 ? phaseRaw : 0) as 0 | 1 | 2 | 3;
  const district = (searchParams.get("district") ?? "").trim().slice(0, 64);
  const mandal = (searchParams.get("mandal") ?? "").trim().slice(0, 96);
  const party = (searchParams.get("party") ?? "").trim().slice(0, 16);
  const unopposedOnly = searchParams.get("unopposed") === "1";
  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);

  const bundle = getTgGpSummaryBundle();
  const headers = {
    "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
  };

  if (q) {
    const hits = queryTgGpRows({ phase, district, mandal, party, unopposedOnly, q, limit: 80 });
    return NextResponse.json({ total: hits.length, hits }, { headers });
  }

  if (district && mandal) {
    const rows = queryTgGpRows({ phase, district, mandal, party, unopposedOnly, limit: 300 });
    return NextResponse.json({ total: rows.length, rows }, { headers });
  }

  if (district && district !== "all") {
    const rows = queryTgGpRows({ phase, district, party, unopposedOnly, limit: 150 });
    return NextResponse.json(
      {
        district,
        summary: bundle.byDistrict[district]?.[phase] ?? null,
        total: rows.length,
        rows,
      },
      { headers }
    );
  }

  return NextResponse.json(
    {
      totalGps: bundle.totalGps,
      declaredGps: bundle.declaredGps,
      unopposedGps: bundle.unopposedGps,
      summary: bundle.byPhase[phase],
    },
    { headers }
  );
}
