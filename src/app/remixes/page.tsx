import { RemixesView } from "@/components/Remixes";
import { getRemixes } from "@/lib/remixes-data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Winner remixes · Winner Intelligence" };

export default function Page() {
  const { remixes, sources } = getRemixes();
  return <RemixesView remixes={JSON.parse(JSON.stringify(remixes))} sources={sources} />;
}
