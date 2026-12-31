import Link from "next/link";
import { tr } from "@/lib/i18n";

export default function NotHere() {
  return <p className="px-6 py-40 text-center text-muted-foreground">{tr("app.notFound")} <Link href="/" className="font-medium text-foreground underline underline-offset-4">{tr("app.backHome")}</Link></p>;
}
