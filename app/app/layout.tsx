import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { connection } from "next/server";
import { Providers } from "@/components/shell/providers";
import { Rail } from "@/components/shell/rail";
import { loadLanguage } from "@/lib/server/language";
import "./globals.css";
import { tr } from "@/lib/i18n";

const font = Figtree({ variable: "--font-app", subsets: ["latin"], display: "swap" });

export const generateMetadata = async (): Promise<Metadata> => { await connection(); loadLanguage(); return { title: { default: "MNM Org", template: "%s | MNM Org" }, description: tr("app.tagline") }; };

/** Every page is made when it is asked for: the language is chosen in the app, not when it is built. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang={loadLanguage()} suppressHydrationWarning className={`${font.variable} font-sans`}>
      <body>
        <Providers>
          <Rail />
          <main className="min-h-dvh pb-24 md:pb-10 md:pl-[76px] lg:pl-[236px]">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
