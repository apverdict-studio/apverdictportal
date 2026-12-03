import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { getAllRaces, getDistrictBySlug } from "@/lib/db";
import { PARTIES } from "@/lib/parties";
import type { PartyCode } from "@/types/election";
import { RaceCard } from "@/components/RaceCard";
import { getConstituenciesForDistrict, getMandalsForDistrict } from "@/lib/hierarchy";
import { ConstituencyCard, MandalCard, UnofficialNote } from "@/components/HierarchyCards";
import { ZpChairCard } from "@/components/ZpChairsSection";
import { ZP_CHAIRS_2026 } from "@/data/zp-chairs-2026.data";

// ISR: Edge-cached for 60s across all 26 districts.
export const revalidate = 18000; // 5 h: elections are over (see IDLE_REFRESH_SECONDS in lib/live-schedule.ts)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const district = getDistrictBySlug(slug);
  if (!district) return { title: "District Not Found" };
  return {
    title: `${district.nameEn} District · ${district.nameTe} – Election Results 2026 & 2024`,
    description: `${district.nameEn} (${district.nameTe}) election results: ${district.panchayats} Gram Panchayats, ZPTC/MPTC mandals, ${district.assemblySeats} Assembly constituencies and Lok Sabha results.`,
  };
}

export default async function DistrictDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const district = getDistrictBySlug(slug);
  if (!district) notFound();

  const [races, mandals] = await Promise.all([
    getAllRaces({ districtSlug: district.slug }),
    getMandalsForDistrict(district.slug),
  ]);
  const constituencies = getConstituenciesForDistrict(district.slug);
  // Markapuram is a new Zilla Parishad; on our 26-district map its area is in Prakasam.
  const zpRows = ZP_CHAIRS_2026.filter((r) => r.districtSlug === district.slug || (district.slug === "prakasam" && r.zp === "markapuram"));
  const latestBySlug = new Map(races.filter((r) => r.type === "assembly" && r.year === 2024).map((r) => [r.slug, r]));
  // Assembly results live on each constituency page; list everything else (Lok Sabha, 2026 local bodies) below.
  const otherRaces = races.filter((r) => r.type !== "assembly");
  const seatEntries = Object.entries(district.seats2024) as Array<[PartyCode, number]>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link
        href="/districts"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-muted hover:text-accent-text"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>All 26 Districts · అన్ని జిల్లాలు</span>
      </Link>

      <div className="mt-4 rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent-text">
              <MapPin className="h-3.5 w-3.5" />
              <span>
                {district.regionEn} · {district.regionTe}
              </span>
            </div>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-ink">
              {district.nameEn}{" "}
              <span className="font-telugu text-accent-text">
                ({district.nameTe})
              </span>
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              HQ: {district.hqEn} · {constituencies.length} Assembly constituencies · {mandals.length} rural mandals
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {seatEntries.map(([party, count]) => (
              <div
                key={party}
                className="rounded-xl px-3.5 py-2 text-center"
                style={{ backgroundColor: PARTIES[party].softBg }}
              >
                <div
                  className="font-mono-num text-xl font-black"
                  style={{ color: PARTIES[party].color }}
                >
                  {count}
                </div>
                <div className="text-[10px] font-bold text-slate-700 dark:text-slate-200">
                  {PARTIES[party].shortEn} · 2024 MLA
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Zilla Parishad chairperson (2026) for this district */}
      {zpRows.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-extrabold text-ink">Zilla Parishad 2026 · జిల్లా పరిషత్</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {zpRows.map((r) => (
              <ZpChairCard key={r.zp} row={r} compact />
            ))}
          </div>
          <div className="mt-2">
            <UnofficialNote text="Chairperson and vice-chairperson as reported from the State Election Commission's list (elected by ZPTC members)." />
          </div>
        </section>
      )}

      {/* Step 1 of the drill-down: constituencies */}
      <section className="mt-8">
        <h2 className="text-lg font-extrabold text-ink">
          Assembly constituencies · అసెంబ్లీ నియోజకవర్గాలు ({constituencies.length})
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">Tap a constituency for its 2014–2024 results and its mandals.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {constituencies.map((c) => (
            <ConstituencyCard key={c.slug} c={c} latest={latestBySlug.get(`${c.slug}-assembly-2024`)} />
          ))}
        </div>
      </section>

      {/* All rural mandals in the district (including any not mapped to a constituency) */}
      {mandals.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-extrabold text-ink">
            Mandals · మండలాలు ({mandals.length}) — 2026 ZPTC &amp; MPTC
          </h2>
          <div className="mt-2">
            <UnofficialNote text="Compiled from trusted media sources, refreshed daily — not SEC-certified." />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {mandals.map((m) => (
              <MandalCard key={m.id} m={m} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-ink">
            Other results in {district.nameEn} ({otherRaces.length})
          </h2>
        </div>

        {otherRaces.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {otherRaces.map((r) => (
              <RaceCard key={r.slug} race={r} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              No individual results recorded for {district.nameEn} yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Results appear here as soon as they are declared. Meanwhile, see the statewide tallies on the home page or
              the official SEC website.
            </p>
            <Link
              href="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-bold text-accent-fg"
            >
              <span>Back to all results</span>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
