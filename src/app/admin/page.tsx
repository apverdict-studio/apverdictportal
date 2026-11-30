import { getAllDistricts, getAllRaces, getDbMode } from "@/lib/db";
import { AdminCountingRoom } from "@/components/AdminCountingRoom";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Counting Room · Live Data Manager",
  description:
    "Publish and update live Andhra Pradesh village, ward, municipal, and constituency results on APVerdict.com.",
};

export default async function AdminPage() {
  const races = await getAllRaces();
  return (
    <AdminCountingRoom
      initialRaces={races}
      districts={getAllDistricts()}
      dbMode={getDbMode()}
    />
  );
}
