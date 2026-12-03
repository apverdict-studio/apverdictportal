import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Serves /ads.txt for Google AdSense publisher verification.
 * Reads NEXT_PUBLIC_ADSENSE_CLIENT (e.g. "ca-pub-1234567890123456") from Vercel env
 * and automatically outputs the standard IAB ads.txt line.
 */
export function GET() {
  const client = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "").trim();
  const match = /^ca-(pub-\d{10,20})$/.exec(client);

  if (!match) {
    return new NextResponse("# Configure NEXT_PUBLIC_ADSENSE_CLIENT in Vercel to enable ads.txt\n", {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  const pubId = match[1];
  const body = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
