import type { Metadata } from "next";
import { LibraryForm } from "@/components/library-form";
import { PageTransition } from "@/components/page-transition";
import { listAllMine } from "@/lib/artworks";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "라이브러리 만들기" };

export default async function NewLibraryPage() {
  const user = await requireUser();
  return (
    <PageTransition>
      <LibraryForm artworks={await listAllMine(user.id)} />
    </PageTransition>
  );
}
