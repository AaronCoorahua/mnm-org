import { respond } from "@/lib/server/respond";
import { version } from "@/lib/server/paths";

export const dynamic = "force-dynamic";
export const GET = () => respond(() => ({ version: version() }));
