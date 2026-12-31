import { chooseLanguage } from "@/lib/server/language";
import { respond } from "@/lib/server/respond";

export const PUT = (req: Request) => respond(async () => void (await chooseLanguage((await req.json()).language)));
