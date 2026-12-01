import { getAllDistricts, getAllRaces, getDbMode, getDbReadHealth } from "@/lib/db";
import { AdminCountingRoom } from "@/components/AdminCountingRoom";

export const dynamic = "force-dynamic";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Counting Room · Live Data Manager",
  description:
    "Publish and update live Andhra Pradesh village, ward, municipal, and constituency results on ManaElectionResults.com.",
};

export default async function AdminPage() {
  const [races, dbHealth] = await Promise.all([getAllRaces(), getDbReadHealth()]);
  return (
    <AdminCountingRoom
      initialRaces={races}
      districts={getAllDistricts()}
      dbMode={getDbMode()}
      dbHealth={dbHealth}
    />
  );
}
