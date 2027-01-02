"use client";
import { Building2, History, House, Plus, SquareKanban, UsersRound, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useAsk } from "@/components/job/ask";
import { agent } from "@/lib/agents";
import { refresh, useOrg, useJobs } from "@/lib/api";
import { myDay, routine } from "@/lib/today";
import { cn } from "@/lib/utils";
import { LanguageMenu } from "./language-menu";
import { ThemeToggle } from "./theme-toggle";
import { PlanUsage } from "./usage";
import { tr } from "@/lib/i18n";

/** Tells you when an agent finishes, whatever screen you are on. */
function useOnFinish() {
  const { data } = useJobs();
  const router = useRouter();
  const here = usePathname();
  const running = useRef(new Set<string>());
  useEffect(() => {
    if (!data) return;
    for (const t of data) {
      if (t.status === "running" || !running.current.has(t.id)) continue;
      void refresh("/api/org", "/api/agents", "/api/team", "/api/usage");
      if (t.status === "stopped" || here === `/t/${t.id}` || (routine(t) && here === "/")) continue;
      const name = agent(t.agent).name;
      const options = { action: { label: tr("common.see"), onClick: () => router.push(routine(t) ? "/" : `/?job=${t.id}`) } };
      // ui: ok 31, it happens on another screen and takes you to it
      if (t.status === "done") toast.success(tr("rail.finished", { name }), options);
      else toast.error(tr("rail.failed", { name }), options);
    }
    running.current = new Set(data.filter((t) => t.status === "running").map((t) => t.id));
  }, [data, here, router]);
}

function LinkTo({ to, icon: Icon, account, children, className }: { to: string; icon: LucideIcon; account?: number; children: string; className?: string }) {
  const filePath = usePathname();
  const active = to === "/" ? filePath === "/" : filePath.startsWith(to) || (to === "/team" && filePath.startsWith("/agent/")) || (to === "/history" && filePath.startsWith("/t/"));
  return (
    <Link href={to} aria-current={active ? "page" : undefined} aria-label={account ? tr("rail.pending", { name: children, n: account }) : children}
      className={cn("group relative flex h-12 items-center justify-center gap-4 rounded-xl px-3 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring max-md:flex-1 lg:justify-start", className)}>
      <span className="relative transition-transform duration-200 ease-smooth group-hover:scale-105 group-active:scale-95">
        <Icon className="size-6" strokeWidth={active ? 2.4 : 1.75} />
        {account ? (
          <motion.span key={account} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="absolute -top-1.5 -right-2 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-background bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground">{account}</motion.span>
        ) : null}
      </span>
      <span className={cn("hidden text-base lg:inline", active && "font-semibold")}>{children}</span>
    </Link>
  );
}

export function Rail() {
  const { data } = useOrg();
  const { data: jobs } = useJobs();
  const ask = useAsk();
  const inToday = usePathname() === "/";
  useOnFinish();
  const d = data && myDay(data, jobs);
  return (
    <nav aria-label={tr("nav.main")} className="fixed z-40 flex bg-background max-md:inset-x-0 max-md:bottom-0 max-md:border-t max-md:px-2 max-md:py-1 md:inset-y-0 md:left-0 md:w-[76px] md:flex-col md:gap-1 md:border-r md:px-3 md:py-6 lg:w-[236px]">
      <Link href="/" aria-label={tr("nav.goHome")} className="mb-7 flex items-center justify-center gap-3 px-3 max-md:hidden lg:justify-start">
        <Image src="/icon.svg" alt="" width={32} height={32} priority unoptimized />
        <span className="hidden text-lg font-semibold tracking-tight lg:inline">MNM Org</span>
      </Link>
      <LinkTo to="/" icon={House} account={d && d.turn.filter((x) => x.now).length}>{tr("nav.today")}</LinkTo>
      <LinkTo to="/plan" icon={SquareKanban}>{tr("nav.plan")}</LinkTo>
      <LinkTo to="/customers" icon={Building2} className="max-md:order-2">{tr("nav.customers")}</LinkTo>
      <LinkTo to="/history" icon={History} className="max-md:order-2">{tr("nav.history")}</LinkTo>
      <LinkTo to="/team" icon={UsersRound} className="max-md:order-2">{tr("nav.team")}</LinkTo>
      <button type="button" aria-label={tr("nav.ask")} onClick={() => ask()} className={cn("flex h-12 items-center justify-center gap-3 rounded-full bg-primary font-semibold text-primary-foreground outline-none transition-[background-color,transform] hover:bg-brand-hover focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 max-md:order-1 max-md:mx-2 max-md:w-12 md:mt-5", inToday && "md:hidden")}><Plus className="size-5" strokeWidth={2.4} /><span className="hidden lg:inline">{tr("nav.ask")}</span></button>
      <PlanUsage />
      <LanguageMenu className="flex h-12 items-center justify-center gap-4 rounded-xl px-3 text-base outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring max-md:hidden lg:justify-start"><span className="hidden lg:inline">{tr("nav.language")}</span></LanguageMenu>
      <ThemeToggle className="flex h-12 items-center justify-center gap-4 rounded-xl px-3 text-base outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring max-md:hidden lg:justify-start"><span className="hidden lg:inline">{tr("nav.theme")}</span></ThemeToggle>
    </nav>
  );
}
