import { Top15View } from "@/components/Top15";
import { getInsights, getTop15 } from "@/lib/top15-data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Top 15 · Winner Intelligence" };

export default function Page() {
  return <Top15View ideas={JSON.parse(JSON.stringify(getTop15()))} insights={JSON.parse(JSON.stringify(getInsights()))} />;
}
