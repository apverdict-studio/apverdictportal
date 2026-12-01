import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNumber, PARTIES } from "@/lib/parties";
import { getWardBody, KIND_LABEL, wardTally, type WardBody } from "@/lib/ward-results";
import { tgBodySlug } from "@/lib/body-slug";
import { getAllRaces, getWardSummaries } from "@/lib/db";
import { getDistrict } from "@/lib/hierarchy";
import { TG_ULB_2026, TG_ULB_2026_SOURCE } from "@/data/tg-ulb-2026.data";
import { TG_DISTRICTS } from "@/data/telangana-elections";
import { AP_ULB_TELUGU } from "@/data/municipal-2026-te";
import { Breadcrumb, PartyPill, UnofficialNote } from "@/components/HierarchyCards";
import type { ElectionRace, PartyCode, ResultSource } from "@/types/election";

export const revalidate = 3600;

// Every AP (123) and Telangana (123) urban body has a page; ward tables only where a source exists.
// Rendered on first request and cached (no build-time prerender: 246 pages would mean a burst of feed reads).

interface BodyView {
  state: "AP" | "TG";
  kind: "C" | "M" | "NP";
  nameEn: string;
  nameTe?: string;
  districtSlug: string;
  districtName: string;
  wards: number;
  /** party -> seats won (null = not reported yet) */
  seats: Array<[PartyCode | "AIFB", number]> | null;
  seatsSource: ResultSource;
  head: ElectionRace | null;
  wardBody: WardBody | null;
}

async function loadBody(slug: string): Promise<BodyView | null> {
  if (slug.startsWith("tg-")) {
    const r = TG_ULB_2026.find((x) => tgBodySlug(x[0], x[1]) === slug);
    if (!r) return null;
    const names: Array<PartyCode | "AIFB"> = ["INC", "BRS", "BJP", "AIMIM", "AIFB", "CPI", "CPM", "OTH"];
    const seats = names.map((p, i) => [p, r[4 + i]] as [PartyCode | "AIFB", number]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    return {
      state: "TG",
      kind: r[0],
      nameEn: r[1],
      districtSlug: r[2],
      districtName: TG_DISTRICTS.find((d) => d.slug === r[2])?.nameEn ?? r[2],
      wards: r[3],
      seats,
      seatsSource: { ...TG_ULB_2026_SOURCE },
      head: null,
      wardBody: getWardBody(slug),
    };
  }
  const summaries = await getWardSummaries();
  const s = summaries.find((w) => w.level === "urban" && w.slug === slug);
  if (!s || !s.kind) return null;
  const headSlug = slug.replace(/-(c|m|np)-2026$/, "-mayor-2026");
  const head = (await getAllRaces({ type: "municipal", year: 2026 })).find((r) => r.slug === headSlug) ?? null;
  const seats = s.won
    ? (Object.entries(s.won) as Array<[PartyCode, number]>).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
    : null;
  return {
    state: "AP",
    kind: s.kind as "C" | "M" | "NP",
    nameEn: s.nameEn,
    nameTe: s.nameTe ?? AP_ULB_TELUGU[slug]?.nameTe,
    districtSlug: s.districtSlug,
    districtName: getDistrict(s.districtSlug)?.nameEn ?? s.districtSlug,
    wards: s.wards,
    seats,
    seatsSource: s.source,
    head,
    wardBody: getWardBody(slug),
  };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const b = await loadBody((await params).slug);
  if (!b) return { title: "Not found" };
  const k = KIND_LABEL[b.kind];
  const st = b.state === "TG" ? "Telangana" : "Andhra Pradesh";
  return {
    title: `${b.nameEn} ${k.en} 2026 Results · ${st}`,
    description: `${b.nameEn} ${k.en} (${b.districtName} district, ${st}) 2026 election: ${b.wards} wards, seats won by each party${
      b.wardBody ? ", and ward-by-ward winners, votes and margins" : ""
    }.`,
  };
}

const partyLabel = (p: string) => (p === "AIFB" ? "AIFB" : (PARTIES[p as PartyCode]?.shortEn ?? p));
const partyColor = (p: string) => (p === "AIFB" ? "#b91c1c" : (PARTIES[p as PartyCode]?.color ?? "#94a3b8"));

export default async function BodyPage({ params }: { params: Promise<{ slug: string }> }) {
  const b = await loadBody((await params).slug);
  if (!b) notFound();
  const k = KIND_LABEL[b.kind];
  const wb = b.wardBody;
  const seats: Array<[string, number]> | null = wb ? wardTally(wb) : b.seats;
  const total = b.wards;
  const majority = Math.floor(total / 2) + 1;
  const declared = seats ? seats.reduce((a, [, n]) => a + n, 0) : 0;
  const closest = wb
    ? wb.wards
        .filter((w) => w.margin !== null)
        .sort((a, c) => (a.margin ?? 0) - (c.margin ?? 0))
        .slice(0, 3)
    : [];
  const stateHome = b.state === "TG" ? { label: "Telangana · తెలంగాణ", href: "/telangana" } : { label: "Andhra Pradesh · ఏపీ", href: "/" };
  const winner = b.head?.candidates.find((c) => c.isWinner) ?? null;
  const runnerUp = b.head?.candidates.find((c) => !c.isWinner) ?? null;
  const wardName = (code: string | null, label: string | null) => label ?? (code ? partyLabel(code) : "—");

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Breadcrumb
        items={[
          stateHome,
          ...(b.state === "AP" ? [{ label: b.districtName, href: `/districts/${b.districtSlug}` }] : [{ label: b.districtName }]),
          { label: `${b.nameEn} ${k.en}` },
        ]}
      />

      <header className="mt-4 rounded-3xl border border-line bg-surface p-6 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-wider text-accent-text">
          {k.en} · {k.te} · 2026
        </div>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-ink">
          {b.nameEn} {(wb?.nameTe || b.nameTe) && <span className="font-telugu text-ink-muted">({wb?.nameTe || b.nameTe})</span>}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {b.districtName} district · {total} wards · majority {majority}
        </p>

        {seats && declared > 0 ? (
          <>
            <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-surface-strong">
              {seats.map(([p, n]) => (
                <div key={p} title={`${p} ${n}`} style={{ width: `${(n / total) * 100}%`, backgroundColor: partyColor(p) }} />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {seats.map(([p, n]) => (
                <li key={p} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-muted px-2.5 py-1 text-xs font-bold text-ink">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: partyColor(p) }} />
                  {partyLabel(p)}
                  <span className="font-mono-num">{n}</span>
                  {n >= majority && p !== "OTH" && (
                    <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">majority</span>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-4 text-sm font-semibold text-ink-muted">Party-wise ward results not reported yet · ఫలితాలు ఇంకా అందలేదు</p>
        )}
      </header>

      {b.head && winner && (
        <section className="mt-6 rounded-2xl border border-line bg-surface p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            {b.kind === "C" ? "Mayor · మేయర్" : "Chairperson · ఛైర్‌పర్సన్"} 2026
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="text-xl font-black text-ink">
              {winner.nameEn}
              {winner.nameTe && winner.nameTe !== winner.nameEn && (
                <span className="ml-2 font-telugu text-base font-bold text-ink-muted">({winner.nameTe})</span>
              )}
            </span>
            <PartyPill party={winner.party} />
            {b.head.status === "unopposed" && <span className="text-xs font-bold text-ink-muted">unopposed</span>}
          </div>
          {winner.votes > 0 && (
            <p className="mt-1 text-sm text-ink-muted">
              <span className="font-mono-num font-bold text-ink">{formatNumber(winner.votes)}</span> votes ({winner.voteShare}%)
              {runnerUp && (
                <>
                  {" "}· runner-up {runnerUp.nameEn} ({partyLabel(runnerUp.party)}) {formatNumber(runnerUp.votes)} · margin{" "}
                  <span className="font-mono-num font-bold text-ink">{formatNumber(winner.votes - runnerUp.votes)}</span>
                </>
              )}
            </p>
          )}
          <Link href={`/result/${b.head.slug}`} className="mt-2 inline-block text-xs font-bold text-link underline">
            Full result →
          </Link>
        </section>
      )}

      <div className="mt-6">
        <UnofficialNote
          text={
            wb
              ? `Ward results transcribed from ${wb.source.label}. Not yet checked by us against the SEC's own documents — the State Election Commission's declaration is final.`
              : `Seats per party: ${b.seatsSource.label}. The State Election Commission's declaration is final.`
          }
        />
      </div>

      {wb ? (
        <>
          {closest.length > 0 && (
            <section className="mt-6 grid gap-3 sm:grid-cols-3">
              {closest.map((w) => (
                <div key={w.no} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Closest fight · ward {w.no}</div>
                  <div className="mt-1 font-extrabold text-ink">{w.winner}</div>
                  <div className="mt-0.5 text-xs text-ink-muted">
                    beat {w.runner} by <span className="font-mono-num font-black text-ink">{formatNumber(w.margin ?? 0)}</span> votes
                  </div>
                </div>
              ))}
            </section>
          )}

          <section className="mt-6 overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
            <h2 className="border-b border-line px-4 py-3 text-sm font-black text-ink">
              Ward-wise results · వార్డుల వారీ ఫలితాలు ({wb.wards.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-surface-muted text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="px-3 py-2.5">Ward</th>
                    <th className="px-3 py-2.5">Winner · {k.seat}</th>
                    <th className="px-3 py-2.5 text-right">Votes</th>
                    <th className="px-3 py-2.5">Runner-up</th>
                    <th className="px-3 py-2.5 text-right">Votes</th>
                    <th className="px-3 py-2.5 text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {wb.wards.map((w) => (
                    <tr key={w.no} id={`ward-${w.no}`} className="hover:bg-surface-muted">
                      <td className="px-3 py-2 align-top">
                        <div className="font-mono-num font-black text-ink">{w.no}</div>
                        {w.seat && !/^(ward|no\.?)\s*\d+$/i.test(w.seat) && <div className="text-[10px] font-semibold text-ink-muted">{w.seat}</div>}
                      </td>
                      <td className="px-3 py-2 align-top">
                        <div className="font-bold text-ink">{w.winner}</div>
                        <PartyPill party={w.party}>{wardName(w.party, w.partyLabel)}</PartyPill>
                        {w.unopposed && <span className="ml-1 text-[10px] font-bold text-ink-muted">unopposed</span>}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right align-top font-semibold text-ink">{w.votes !== null ? formatNumber(w.votes) : "—"}</td>
                      <td className="px-3 py-2 align-top">
                        {w.runner ? (
                          <>
                            <div className="text-ink-muted">{w.runner}</div>
                            {w.runnerParty && <PartyPill party={w.runnerParty}>{wardName(w.runnerParty, w.runnerPartyLabel)}</PartyPill>}
                          </>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right align-top text-ink-muted">{w.runnerVotes !== null ? formatNumber(w.runnerVotes) : "—"}</td>
                      <td className="font-mono-num px-3 py-2 text-right align-top font-bold text-ink">{w.margin !== null ? formatNumber(w.margin) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <section className="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface-muted p-5 text-sm text-ink-muted">
          <div className="font-black text-ink">Ward-by-ward results · వార్డుల వారీ ఫలితాలు</div>
          <p className="mt-1">
            Individual ward winners for {b.nameEn} have not been published in a source we can use yet. They will appear here once
            the State Election Commission&apos;s ward-wise list is added.
          </p>
        </section>
      )}

      <p className="mt-4 text-xs text-ink-muted">
        Source:{" "}
        {(wb?.source.url ?? b.seatsSource.url) ? (
          <a href={wb?.source.url ?? b.seatsSource.url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-link underline">
            {wb?.source.label ?? b.seatsSource.label}
          </a>
        ) : (
          <span className="font-semibold">{b.seatsSource.label}</span>
        )}
      </p>

      <div className="mt-8">
        <Link href={stateHome.href} className="rounded-xl bg-accent px-4 py-2 text-sm font-bold text-accent-fg hover:bg-accent-hover">
          ← Back to results · ఫలితాలకు తిరిగి
        </Link>
      </div>
    </div>
  );
}
