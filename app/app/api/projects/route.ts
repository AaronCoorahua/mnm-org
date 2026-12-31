import { link, projects, unlink } from "@/lib/server/projects";
import { respond } from "@/lib/server/respond";

export const dynamic = "force-dynamic";
export const GET = () => respond(() => projects());
export const POST = (req: Request) => respond(async () => {
  const p = await req.json();
  return p.action === "remove" ? unlink(String(p.path)) : link(String(p.path ?? ""));
});
