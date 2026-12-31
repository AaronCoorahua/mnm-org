import { respond } from "@/lib/server/respond";
import { adjust, automatic, run } from "@/lib/server/routines";

export const dynamic = "force-dynamic";
export const GET = () => respond(() => automatic());
export const POST = (req: Request) => respond(async () => {
  const p = await req.json();
  return p.action === "run" ? run(String(p.id)) : adjust(p);
});
