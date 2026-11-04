import { getProject } from "@/lib/db";
import { analyse } from "@/lib/analysis";

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((x) => /^[a-z0-9]{3,12}$/.test(x)).slice(0, 60);
  const projects = ids.map((id) => getProject(id)).filter(Boolean);
  return Response.json({ projects: projects.map((p) => ({ project: p, analysis: analyse(p!) })) });
}
