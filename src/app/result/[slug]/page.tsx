import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllRaces, getRaceBySlug, getRaceMargin } from "@/lib/db";
import { formatNumber } from "@/lib/parties";
import { RaceDetailClient } from "@/components/RaceDetailClient";

// ISR: Edge-cached for 30s; invalidated on-demand when Admin updates this race.
export const revalidate = 30;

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
    ? `${leader.nameEn} (${leader.party}) won/leads ${race.titleEn} by +${formatNumber(margin)} votes${race.turnout > 0 ? ` (${race.turnout}% turnout)` : ""}. Live stats & historical comparison on TeluguElectionResults.com.`
    : `${race.titleEn} election result on TeluguElectionResults.com.`;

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

  const all = await getAllRaces();
  const related = all
    .filter(
      (r) =>
        r.slug !== race.slug &&
        (r.districtSlug === race.districtSlug || r.type === race.type)
    )
    .slice(0, 3);

  return <RaceDetailClient race={race} relatedRaces={related} />;
}
