import { handovers } from "@/lib/server/team";
import { respond } from "@/lib/server/respond";

export const dynamic = "force-dynamic";
export const GET = () => respond(handovers);
