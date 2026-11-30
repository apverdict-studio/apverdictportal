import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, PlusCircle } from "lucide-react";
import { getAllRaces, getDistrictBySlug } from "@/lib/db";
import { PARTIES } from "@/lib/parties";
import type { PartyCode } from "@/types/election";
import { RaceCard } from "@/components/RaceCard";

// ISR: Edge-cached for 60s across all 26 districts.
export const revalidate = 60;

export default async function DistrictDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const district = getDistrictBySlug(slug);
  if (!district) notFound();

  const races = await getAllRaces({ districtSlug: district.slug });
  const seatEntries = Object.entries(district.seats2024) as Array<[PartyCode, number]>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link
        href="/districts"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-amber-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>All 26 Districts · అన్ని జిల్లాలు</span>
      </Link>

      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0e1525] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <MapPin className="h-3.5 w-3.5" />
              <span>
                {district.regionEn} · {district.regionTe}
              </span>
            </div>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
              {district.nameEn}{" "}
              <span className="font-telugu text-amber-600 dark:text-amber-400">
                ({district.nameTe})
              </span>
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              HQ: {district.hqEn} · ~{district.votersLakhs}L Voters · {district.mandals} Mandals ·{" "}
              {district.panchayats} Gram Panchayats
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

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Races in {district.nameEn} ({races.length})
          </h2>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Add Village / Ward Result</span>
          </Link>
        </div>

        {races.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {races.map((r) => (
              <RaceCard key={r.slug} race={r} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#0e1525]">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              No individual village or constituency scorecards seeded for {district.nameEn} yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Use the Counting Room to publish live Sarpanch, Municipal, or MLA results for {district.nameEn} in seconds.
            </p>
            <Link
              href="/admin"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white dark:bg-amber-500 dark:text-slate-950"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Open Counting Room</span>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
