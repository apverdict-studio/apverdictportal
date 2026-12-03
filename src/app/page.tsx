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
export const revalidate = 18000; // 5 h: elections are over (see IDLE_REFRESH_SECONDS in lib/live-schedule.ts)

export default async function HomePage() {
  const [races, liveWebUpdates, wardSummaries, unofficialStatus, gpDistrictSummaries] = await Promise.all([
    getAllRaces(),
    getLiveWebUpdates().catch(() => []),
    getWardSummaries(),
    getUnofficialStatus(),
    getGpDistrictSummaries().catch(() => ({ updated: null, byDistrict: {} })),
  ]);

  // Keep initial SSR payload lean for rural 4G Android users (~750KB smaller):
  // send current-cycle (2024 & 2026) races upfront while 2014/2019 historical races load on demand when selected.
  const initialRaces = races.filter((r) => r.year >= 2024);

  return (
    <HomeClient
      races={initialRaces}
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
