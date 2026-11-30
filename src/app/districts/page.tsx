import { getAllDistricts } from "@/lib/db";
import { DistrictsClient } from "@/components/DistrictsClient";

export const metadata = {
  title: "All 26 Districts of Andhra Pradesh",
  description:
    "Browse election results across all 26 districts of Andhra Pradesh — North Andhra, Coastal Andhra & Rayalaseema.",
};

export default function DistrictsPage() {
  return <DistrictsClient districts={getAllDistricts()} />;
}
