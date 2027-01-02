import { Conversation } from "@/components/job/conversation";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <Conversation id={(await params).id} />;
}
