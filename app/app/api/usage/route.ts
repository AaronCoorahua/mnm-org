import { respond } from "@/lib/server/respond";
import { usage } from "@/lib/server/usage";

export const dynamic = "force-dynamic";
export const GET = () => respond(async () => ({ usage: await usage() }));
