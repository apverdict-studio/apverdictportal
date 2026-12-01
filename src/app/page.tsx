import {
  getAllDistricts,
  getAllRaces,
  getLiveBulletins,
  getStatewideTallies,
  getTallyBook,
  getUnofficialStatus,
  getWardSummaries,
} from "@/lib/db";
import { getLiveWebUpdates } from "@/lib/live-feed";
import { HomeClient } from "@/components/HomeClient";
import { buildSarpanchTree } from "@/lib/hierarchy";
import { getGpDistrictSummaries } from "@/lib/unofficial/gp-feed";

// ISR: Serve from Edge CDN cache for 30s (handles 100K+ concurrent users at $0 DB load),
// and automatically refreshes live web headlines + Supabase results in the background.
export const revalidate = 30;

export default async function HomePage() {
  const [races, liveWebUpdates, wardSummaries, unofficialStatus, gpDistrictSummaries] = await Promise.all([
    getAllRaces(),
    getLiveWebUpdates().catch(() => []),
    getWardSummaries(),
    getUnofficialStatus(),
    getGpDistrictSummaries().catch(() => ({ updated: null, byDistrict: {} })),
  ]);

  return (
    <HomeClient
      races={races}
      districts={getAllDistricts()}
      tallies={getStatewideTallies(races)}
      tallyBook={getTallyBook()}
      wardSummaries={wardSummaries}
      unofficialStatus={unofficialStatus}
      bulletins={getLiveBulletins(races)}
      liveWebUpdates={liveWebUpdates}
      sarpanchTree={buildSarpanchTree(wardSummaries)}
      gpDistrictSummaries={gpDistrictSummaries}
    />
  );
}
