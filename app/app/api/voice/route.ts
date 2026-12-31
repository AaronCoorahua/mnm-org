import { respond } from "@/lib/server/respond";
import { transcribe } from "@/lib/server/voice";

export const POST = (req: Request) => respond(async () => ({ text: await transcribe(await req.arrayBuffer(), req.headers.get("content-type") ?? "") }));
