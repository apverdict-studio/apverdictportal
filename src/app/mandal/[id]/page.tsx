import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { PartyCode } from "@/types/election";
import { getDistrict, getMandal } from "@/lib/hierarchy";
import { getGpFeed } from "@/lib/unofficial/gp-feed";
import { Breadcrumb, PartyPill, UnofficialNote } from "@/components/HierarchyCards";
import { PartyFlag } from "@/components/PartyFlag";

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
  const { id } = await params;
  const [m, gpFeed] = await Promise.all([getMandal(id), getGpFeed().catch(() => null)]);
  if (!m) notFound();
  const district = getDistrict(m.districtSlug);
  const zParty = m.zptc?.won ? (Object.keys(m.zptc.won)[0] as PartyCode) : null;
  const mptc = (m.mptc?.won ? (Object.entries(m.mptc.won) as Array<[PartyCode, number]>) : []).sort((a, b) => b[1] - a[1]);
  const mTotal = mptc.reduce((a, [, n]) => a + n, 0);
  const ac = m.constituencies[0];
  const gpRows = (gpFeed?.rowsByMandal.get(m.id) ?? []).slice().sort((a, b) => a.villageEn.localeCompare(b.villageEn));
  const gpBucket = gpFeed?.byMandal[m.id]?.[0] ?? null;
  const gpParties = gpBucket
    ? (Object.entries(gpBucket.byParty) as Array<[PartyCode, number]>).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
    : [];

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
        <UnofficialNote text="2026 results compiled from news reports (ETV Bharat), refreshed daily — not SEC-certified." />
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

      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0e1525] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              Villages (Gram Panchayats · Sarpanch 2026) · గ్రామ పంచాయతీలు
            </h2>
            {gpBucket && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {formatNumber(gpBucket.declared)} / {formatNumber(gpBucket.total)} declared
                {gpBucket.unopposed > 0 ? ` · ${formatNumber(gpBucket.unopposed)} unopposed (ఏకగ్రీవం)` : ""}
              </p>
            )}
          </div>
          {gpParties.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {gpParties.map(([p, n]) => (
                <PartyPill key={p} party={p}>
                  {PARTIES[p]?.shortEn ?? p} {formatNumber(n)}
                </PartyPill>
              ))}
            </div>
          )}
        </div>

        {gpRows.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Panchayat / పంచాయతీ</th>
                  <th className="px-3 py-2.5">Phase</th>
                  <th className="px-3 py-2.5">Sarpanch Winner / విజేత</th>
                  <th className="px-3 py-2.5">Backed by</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {gpRows.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                    <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-white">
                      <div>{v.villageTe}</div>
                      {v.villageEn !== v.villageTe && (
                        <div className="text-[11px] font-medium text-slate-500">{v.villageEn}</div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">P{v.phase}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-white">
                      {v.winnerTe || <span className="font-normal text-slate-400">Result awaited</span>}
                    </td>
                    <td className="px-3 py-2.5">
                      {v.party ? (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-black"
                          style={{ background: PARTIES[v.party].softBg, color: PARTIES[v.party].tintText }}
                        >
                          <PartyFlag party={v.party} size="xs" />
                          {PARTIES[v.party].shortEn}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {v.status === "unopposed" ? (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                          Unopposed · ఏకగ్రీవం
                        </span>
                      ) : v.status === "won" || v.status === "reported" ? (
                        <span className="rounded bg-sky-100 px-2 py-0.5 font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                          Won
                        </span>
                      ) : (
                        <span className="text-slate-400">Awaited</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Village-level Sarpanch results for this mandal are awaited.
          </p>
        )}
      </section>
    </div>
  );
}
