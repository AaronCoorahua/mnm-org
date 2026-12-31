import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Profile, ProfileLoading } from "@/components/agent/profile";
import { AGENTS } from "@/lib/agents";

type P = { params: Promise<{ id: string }> };
const find = async ({ params }: P) => { const { id } = await params; return AGENTS.find((a) => a.id === id); };

export const generateMetadata = async (p: P): Promise<Metadata> => ({ title: (await find(p))?.name });
export default async function Page(p: P) {
  const a = await find(p);
  if (!a) notFound();
  return <Suspense fallback={<ProfileLoading />}><Profile key={a.id} id={a.id} /></Suspense>;
}
