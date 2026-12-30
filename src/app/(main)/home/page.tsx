import type { Metadata } from "next";
import { ArtStreamView } from "@/components/home/art-stream-view";
import { PageTransition } from "@/components/page-transition";
import { requireUser } from "@/lib/session";
import { parseTopic } from "@/lib/topics";

export const metadata: Metadata = { title: "홈" };

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  await requireUser();
  return (
    <PageTransition>
      <ArtStreamView topic={parseTopic((await searchParams).topic)} />
    </PageTransition>
  );
}
