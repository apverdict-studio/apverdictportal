import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getRaceBySlug, getRaceMargin } from "@/lib/db";
import { ELECTION_TYPE_LABELS, formatNumber, PARTIES } from "@/lib/parties";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawSlug = searchParams.get("slug");
  const slug =
    rawSlug && /^[a-z0-9-]{1,96}$/.test(rawSlug) ? rawSlug : null;
  const found = slug ? await getRaceBySlug(slug) : null;
  // Never render a shareable result card for demo/sample records.
  const race = found && !found.isSampleData ? found : null;

  if (!race) {
    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "linear-gradient(135deg, #090d16 0%, #111827 55%, #1e293b 100%)",
            color: "#ffffff",
            padding: "56px 64px",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: "linear-gradient(135deg, #0070f2, #7a3fe0)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 900,
                fontSize: 26,
              }}
            >
              TE
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em" }}>
                TeluguElectionResults.com
              </span>
              <span style={{ fontSize: 18, color: "#94a3b8" }}>
                Independent Andhra Pradesh &amp; Telangana Election Results Portal
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 58, fontWeight: 900, lineHeight: 1.1 }}>
              Panchayat to Parliament.
            </div>
            <div style={{ fontSize: 28, color: "#cbd5e1" }}>
              AP &amp; Telangana · Instant village, ward, mandal &amp; constituency results · Live margins
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTop: "1px solid rgba(255,255,255,0.14)",
              paddingTop: 24,
              fontSize: 20,
              color: "#4da6ff",
              fontWeight: 700,
            }}
          >
            <span>59 Districts (26 AP + 33 TG) · 13,208 AP Panchayats · 294 Assembly · 42 LS</span>
            <span>TeluguElectionResults.com</span>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600",
        },
      }
    );
  }

  const { leader, runnerUp, margin } = getRaceMargin(race);
  const leaderParty = leader ? PARTIES[leader.party] : PARTIES.OTH;
  const typeLabel = ELECTION_TYPE_LABELS[race.type];

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #090d16 0%, #111827 60%, #0f172a 100%)",
          color: "#ffffff",
          padding: "48px 60px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "linear-gradient(135deg, #0070f2, #7a3fe0)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 900,
                fontSize: 20,
              }}
            >
              TE
            </div>
            <span style={{ fontSize: 26, fontWeight: 800 }}>TeluguElectionResults.com</span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.16)",
              borderRadius: 999,
              padding: "8px 20px",
              fontSize: 18,
              fontWeight: 700,
              color: "#f8fafc",
            }}
          >
            <span>{typeLabel.en}</span>
            <span style={{ color: "#f59e0b" }}>· {race.year}</span>
          </div>
        </div>

        {/* Race Heading */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 52, fontWeight: 900, letterSpacing: "-0.02em" }}>
            {race.titleEn}
          </div>
          <div style={{ fontSize: 22, color: "#94a3b8" }}>{race.subtitleEn}</div>
        </div>

        {/* Winner Highlight Box */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "rgba(255,255,255,0.06)",
            border: `2px solid ${leaderParty.color}`,
            borderRadius: 24,
            padding: "28px 34px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <span
              style={{
                fontSize: 16,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: leaderParty.color,
                fontWeight: 800,
              }}
            >
              {race.status === "declared" ? "DECLARED WINNER" : "LEADING"} · {leaderParty.shortEn}
            </span>
            <span style={{ fontSize: 38, fontWeight: 900 }}>
              {leader?.nameEn ?? "Awaiting Count"}
            </span>
            {runnerUp && (
              <span style={{ fontSize: 19, color: "#cbd5e1" }}>
                Runner-up: {runnerUp.nameEn} ({runnerUp.party}) — {formatNumber(runnerUp.votes)} votes
              </span>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
            <span style={{ fontSize: 16, color: "#94a3b8", fontWeight: 700 }}>MARGIN</span>
            <span style={{ fontSize: 44, fontWeight: 900, color: "#34d399" }}>
              +{formatNumber(margin)}
            </span>
            <span style={{ fontSize: 18, color: "#e2e8f0" }}>
              {formatNumber(leader?.votes ?? 0)} votes ({leader?.voteShare ?? 0}%)
            </span>
          </div>
        </div>

        {/* Footer stats */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 19,
            color: "#94a3b8",
          }}
        >
          <span>
            Turnout: <strong style={{ color: "#fff" }}>{race.turnout > 0 ? `${race.turnout}%` : "—"}</strong> · Votes Polled:{" "}
            <strong style={{ color: "#fff" }}>{race.votesPolled > 0 ? formatNumber(race.votesPolled) : "—"}</strong>
          </span>
          <span style={{ color: "#4da6ff", fontWeight: 800 }}>
            Check your village at TeluguElectionResults.com
          </span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
