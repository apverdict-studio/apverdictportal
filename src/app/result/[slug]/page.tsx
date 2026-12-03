import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllRaces, getRaceBySlug, getRaceMargin, getWardSummaries } from "@/lib/db";
import { getWardBody } from "@/lib/ward-results";
import { formatNumber } from "@/lib/parties";
import { RaceDetailClient } from "@/components/RaceDetailClient";
import { AdSlot } from "@/components/AdSlot";

// ISR: Edge-cached for 30s; invalidated on-demand when Admin updates this race.
export const revalidate = 18000; // 5 h: elections are over (see IDLE_REFRESH_SECONDS in lib/live-schedule.ts)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const race = await getRaceBySlug(slug);
  if (!race) return { title: "Result Not Found" };

  const { leader, margin } = getRaceMargin(race);
  const title = `${race.titleEn} (${race.year}) · ${race.titleTe}`;
  const description = leader
    ? `${leader.nameEn} (${leader.party}) won/leads ${race.titleEn} by +${formatNumber(margin)} votes${race.turnout > 0 ? ` (${race.turnout}% turnout)` : ""}. Live stats & historical comparison on ManaElectionResults.com.`
    : `${race.titleEn} election result on ManaElectionResults.com.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [
        {
          url: `/api/og?slug=${encodeURIComponent(race.slug)}`,
          width: 1200,
          height: 630,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/api/og?slug=${encodeURIComponent(race.slug)}`],
    },
  };
}

export default async function RaceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const race = await getRaceBySlug(slug);
  if (!race) notFound();

  const [all, summaries] = await Promise.all([
    getAllRaces(),
    race.type === "municipal" && race.year === 2026 ? getWardSummaries() : Promise.resolve([]),
  ]);
  const baseSlug = race.slug.replace(/-mayor-2026$/, "");
  const urbanBody =
    race.type === "municipal" && race.year === 2026
      ? summaries.find((w) => w.level === "urban" && w.slug.replace(/-(c|m|np)-2026$/, "") === baseSlug) ?? null
      : null;
  const wardBody = urbanBody ? getWardBody(urbanBody.slug) : null;

  const related = all
    .filter(
      (r) =>
        r.slug !== race.slug &&
        (r.districtSlug === race.districtSlug || r.type === race.type)
    )
    .slice(0, 3);

  return (
    <>
      <RaceDetailClient
        race={race}
        relatedRaces={related}
        urbanBody={urbanBody}
        wardBody={wardBody}
      />
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <AdSlot position="bottom" />
      </div>
    </>
  );
}
