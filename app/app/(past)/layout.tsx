import { PastLayout } from "@/components/job/past";

/** The history stays at the side when going from one conversation to another. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <PastLayout>{children}</PastLayout>;
}
