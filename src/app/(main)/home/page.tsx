import type { Metadata } from "next";
import { ArtStreamView } from "@/components/home/art-stream-view";
import { PageTransition } from "@/components/page-transition";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "홈" };

export default async function HomePage() {
  await requireUser();
  return (
    <PageTransition>
      <ArtStreamView />
    </PageTransition>
  );
}
