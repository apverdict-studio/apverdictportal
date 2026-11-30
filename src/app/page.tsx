import {
  getAllDistricts,
  getAllRaces,
  getDbMode,
  getLiveBulletins,
  getStatewideTallies,
} from "@/lib/db";
import { HomeClient } from "@/components/HomeClient";

// ISR: Serve from Edge CDN cache for 30s (handles 100K+ concurrent users at $0 DB load),
// and instantly invalidate via revalidateTag("races") when Admin publishes live results.
export const revalidate = 30;

export default async function HomePage() {
  const [races, districts, tallies, bulletins] = await Promise.all([
    getAllRaces(),
    Promise.resolve(getAllDistricts()),
    Promise.resolve(getStatewideTallies()),
    Promise.resolve(getLiveBulletins()),
  ]);

  return (
    <HomeClient
      races={races}
      districts={districts}
      tallies={tallies}
      bulletins={bulletins}
      dbMode={getDbMode()}
    />
  );
}
