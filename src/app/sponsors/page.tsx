import { getMumbaiEvent } from "@/lib/db";
import { getSponsorIntel } from "@/lib/intel";
import { SponsorIntelView } from "@/components/SponsorIntel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sponsor intelligence · Winner Intelligence" };

export default function Page() {
  const intel = getSponsorIntel();
  const ev = getMumbaiEvent();
  return <SponsorIntelView intel={JSON.parse(JSON.stringify(intel))} mumbaiStatus={ev ? String(ev.status) : "unknown"} />;
}
