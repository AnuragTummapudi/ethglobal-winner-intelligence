import { getProject } from "@/lib/db";
import { analyse } from "@/lib/analysis";

export async function GET(_req: Request, ctx: RouteContext<"/api/projects/[uuid]">) {
  const { uuid } = await ctx.params;
  if (!/^[a-z0-9]{3,12}$/.test(uuid)) return Response.json({ error: "Invalid project id" }, { status: 400 });
  const p = getProject(uuid);
  if (!p) return Response.json({ error: "Project not found in the verified dataset" }, { status: 404 });
  return Response.json({ project: p, analysis: analyse(p) });
}
