import {
  getAllDistricts,
  getAllRaces,
  getLiveBulletins,
  getStatewideTallies,
} from "@/lib/db";
import { getLiveWebUpdates } from "@/lib/live-feed";
import { HomeClient } from "@/components/HomeClient";

// ISR: Serve from Edge CDN cache for 30s (handles 100K+ concurrent users at $0 DB load),
// and automatically refreshes live web headlines + Supabase results in the background.
export const revalidate = 30;

export default async function HomePage() {
  const [races, districts, tallies, bulletins, liveWebUpdates] =
    await Promise.all([
      getAllRaces(),
      Promise.resolve(getAllDistricts()),
      Promise.resolve(getStatewideTallies()),
      Promise.resolve(getLiveBulletins()),
      getLiveWebUpdates().catch(() => []),
    ]);

  return (
    <HomeClient
      races={races}
      districts={districts}
      tallies={tallies}
      bulletins={bulletins}
      liveWebUpdates={liveWebUpdates}
    />
  );
}
