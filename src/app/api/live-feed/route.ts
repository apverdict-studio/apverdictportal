import { NextResponse } from "next/server";
import { getLiveWebUpdates } from "@/lib/live-feed";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const updates = await getLiveWebUpdates();
    return NextResponse.json(
      {
        ok: true,
        fetchedAt: new Date().toISOString(),
        updates,
      },
      {
        headers: {
          "Cache-Control":
            "public, max-age=18000, s-maxage=18000, stale-while-revalidate=18000" /* 5 h: elections are over */,
        },
      }
    );
  } catch {
    return NextResponse.json(
      { ok: false, fetchedAt: new Date().toISOString(), updates: [] },
      { status: 200 }
    );
  }
}
