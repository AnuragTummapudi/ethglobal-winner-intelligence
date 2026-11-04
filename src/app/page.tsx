import { Explorer } from "@/components/Explorer";
import { getEvents, getMeta, getProjects } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) (Array.isArray(v) ? v : v ? [v] : []).forEach((x) => qs.append(k, x));
  return <Explorer projects={getProjects()} events={getEvents()} meta={getMeta()} initialQuery={qs.toString()} />;
}
