import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNumber, PARTIES } from "@/lib/parties";
import {
  getConstituencyBySlug,
  getConstituencyResults,
  getDistrict,
  getMandalsForConstituency,
  wikipediaUrlForConstituency,
} from "@/lib/hierarchy";
import { Breadcrumb, MandalCard, PartyPill, UnofficialNote } from "@/components/HierarchyCards";

export const revalidate = 300;

// Rendered on first visit, then cached (ISR). Not prerendered at build time, so a deploy never
// fires 175 parallel requests at the upstream sources.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = getConstituencyBySlug((await params).slug);
  if (!c) return { title: "Constituency not found" };
  return {
    title: `${c.nameEn} Assembly Constituency · ${c.nameTe} · Results 2014–2024 & Mandals`,
    description: `${c.nameEn} (AC #${c.no}) Assembly election results for 2024, 2019 and 2014 (ECI), with its mandals and 2026 ZPTC / MPTC results.`,
  };
}

export default async function ConstituencyPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = getConstituencyBySlug((await params).slug);
  if (!c) notFound();
  const district = getDistrict(c.districtSlug);
  const [results, { mandals, towns }] = await Promise.all([getConstituencyResults(c), getMandalsForConstituency(c)]);
  const wiki = wikipediaUrlForConstituency(c.no);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Breadcrumb
        items={[
          { label: "All districts · అన్ని జిల్లాలు", href: "/districts" },
          { label: `${district?.nameEn ?? c.districtSlug} · ${district?.nameTe ?? ""}`, href: `/districts/${c.districtSlug}` },
          { label: `${c.nameEn} · ${c.nameTe}` },
        ]}
      />

      <header className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0e1525]">
        <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          Assembly Constituency #{c.no} · అసెంబ్లీ నియోజకవర్గం
        </div>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
          {c.nameEn} <span className="text-amber-600 dark:text-amber-400">({c.nameTe})</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {district?.nameEn} District · {mandals.length} mandal{mandals.length === 1 ? "" : "s"}
          {towns.length ? ` · ${towns.join(", ")}` : ""}
        </p>
      </header>

      {/* Results by year */}
      <section className="mt-8">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Assembly results · అసెంబ్లీ ఫలితాలు</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          {results.map((r) => {
            const [w, ru] = r.candidates;
            return (
              <Link
                key={r.slug}
                href={`/result/${r.slug}`}
                className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-amber-400 hover:shadow-md dark:border-slate-800 dark:bg-[#0e1525]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-slate-900 dark:text-white">{r.year}</span>
                  {w && <PartyPill party={w.party} />}
                </div>
                {w && (
                  <div className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                    {w.nameEn}
                    <span className="ml-1 text-xs font-semibold text-slate-500">{formatNumber(w.votes)} votes</span>
                  </div>
                )}
                {ru && (
                  <div className="mt-0.5 text-xs text-slate-500">
                    vs {ru.nameEn} ({PARTIES[ru.party]?.shortEn}) · margin{" "}
                    <strong className="text-emerald-600 dark:text-emerald-400">+{formatNumber(w.votes - ru.votes)}</strong>
                  </div>
                )}
                <div className="mt-2 text-[11px] text-slate-400">
                  {r.turnout > 0 ? `Turnout ${r.turnout}% · ` : ""}
                  {r.source?.label}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Mandals */}
      <section className="mt-10">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Mandals · మండలాలు ({mandals.length}) — 2026 ZPTC &amp; MPTC
        </h2>
        <div className="mt-2">
          <UnofficialNote text="2026 ZPTC / MPTC results compiled from news reports (ETV Bharat via apelectionresults.com), refreshed daily — not SEC-certified." />
        </div>
        {mandals.length > 0 ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mandals.map((m) => (
              <MandalCard key={m.id} m={m} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:bg-slate-900/50">
            This constituency is mostly urban (no rural mandals with ZPTC/MPTC seats are mapped to it).
          </p>
        )}
        {wiki && (
          <p className="mt-3 text-[11px] text-slate-400">
            Mandal composition: <a href={wiki} target="_blank" rel="noopener noreferrer" className="underline">Wikipedia</a> (2008 delimitation).
          </p>
        )}
      </section>
    </div>
  );
}
