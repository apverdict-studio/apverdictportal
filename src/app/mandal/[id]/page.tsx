import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { PartyCode } from "@/types/election";
import { getDistrict, getMandal } from "@/lib/hierarchy";
import { Breadcrumb, PartyPill, UnofficialNote } from "@/components/HierarchyCards";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const m = await getMandal((await params).id);
  if (!m) return { title: "Mandal not found" };
  return {
    title: `${m.nameEn} Mandal · 2026 ZPTC & MPTC Results`,
    description: `${m.nameEn} mandal: 2026 ZPTC winner and MPTC seats by party (unofficial), with its Assembly constituency.`,
  };
}

export default async function MandalPage({ params }: { params: Promise<{ id: string }> }) {
  const m = await getMandal((await params).id);
  if (!m) notFound();
  const district = getDistrict(m.districtSlug);
  const zParty = m.zptc?.won ? (Object.keys(m.zptc.won)[0] as PartyCode) : null;
  const mptc = (m.mptc?.won ? (Object.entries(m.mptc.won) as Array<[PartyCode, number]>) : []).sort((a, b) => b[1] - a[1]);
  const mTotal = mptc.reduce((a, [, n]) => a + n, 0);
  const ac = m.constituencies[0];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Breadcrumb
        items={[
          { label: "All districts · అన్ని జిల్లాలు", href: "/districts" },
          { label: district?.nameEn ?? m.districtSlug, href: `/districts/${m.districtSlug}` },
          ...(ac ? [{ label: `${ac.nameEn} (AC)`, href: `/constituency/${ac.slug}` }] : []),
          { label: `${m.nameEn} Mandal` },
        ]}
      />

      <header className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0e1525]">
        <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">Mandal · మండలం</div>
        <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 dark:text-white">{m.nameEn}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {district?.nameEn} District
          {m.constituencies.length > 0 && (
            <>
              {" · "}Assembly constituency:{" "}
              {m.constituencies.map((c, i) => (
                <span key={c.slug}>
                  {i > 0 && ", "}
                  <Link href={`/constituency/${c.slug}`} className="font-bold text-amber-700 underline dark:text-amber-300">
                    {c.nameEn}
                  </Link>
                </span>
              ))}
            </>
          )}
        </p>
      </header>

      <div className="mt-6">
        <UnofficialNote text="2026 results compiled from news reports (ETV Bharat via apelectionresults.com), refreshed daily — not SEC-certified." />
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0e1525]">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">ZPTC 2026 · జెడ్పీటీసీ</h2>
          {zParty ? (
            <div className="mt-3">
              <PartyPill party={zParty}>{PARTIES[zParty]?.nameEn}</PartyPill>
              <div className="mt-2 text-lg font-black text-slate-900 dark:text-white">{m.zptc?.winnerName}</div>
              <div className="text-xs text-slate-500">Winner (one ZPTC seat per mandal)</div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Result not reported yet.</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0e1525]">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-500">MPTC 2026 · ఎంపీటీసీ</h2>
          {mTotal > 0 ? (
            <>
              <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                {mptc.map(([p, n]) => (
                  <div key={p} style={{ width: `${(n / mTotal) * 100}%`, backgroundColor: PARTIES[p]?.color }} />
                ))}
              </div>
              <ul className="mt-3 space-y-1.5">
                {mptc.map(([p, n]) => (
                  <li key={p} className="flex items-center justify-between text-sm">
                    <PartyPill party={p}>{PARTIES[p]?.shortEn ?? p}</PartyPill>
                    <span className="font-mono-num font-bold text-slate-800 dark:text-slate-100">{formatNumber(n)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 text-xs text-slate-500">{formatNumber(mTotal)} MPTC seats reported</div>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">Results not reported yet.</p>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-5 text-sm dark:border-slate-700 dark:bg-slate-900/40">
        <h2 className="font-black text-slate-900 dark:text-white">Villages (Gram Panchayats) · గ్రామ పంచాయతీలు</h2>
        <p className="mt-1 text-slate-600 dark:text-slate-300">
          Village-level sarpanch results aren’t published by any source yet — sarpanch polls are held without party symbols
          and only statewide totals per phase have been reported. Village results will appear here once they are available
          (official SEC lists or results entered in the Counting Room).
        </p>
      </section>
    </div>
  );
}
