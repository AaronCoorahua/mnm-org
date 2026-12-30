import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { Proveedores } from "@/components/marco/proveedores";
import { Riel } from "@/components/marco/riel";
import "./globals.css";

const letra = Figtree({ variable: "--letra", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = { title: { default: "MNM Org", template: "%s | MNM Org" }, description: "Tu empresa y tu equipo de agentes" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning className={`${letra.variable} font-sans`}>
      <body>
        <Proveedores>
          <Riel />
          <main className="min-h-dvh pb-24 md:pb-10 md:pl-[76px] xl:pl-[236px]">{children}</main>
        </Proveedores>
      </body>
    </html>
  );
}
