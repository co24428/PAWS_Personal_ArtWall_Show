import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LibraryForm } from "@/components/library-form";
import { PageTransition } from "@/components/page-transition";
import { listAllMine } from "@/lib/artworks";
import { findLibrary } from "@/lib/libraries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "라이브러리 수정" };

export default async function EditLibraryPage({ params }: PageProps<"/l/[id]/edit">) {
  const user = await requireUser();
  const library = await findLibrary(user.id, (await params).id);
  if (!library?.isMine) notFound();
  return (
    <PageTransition>
      <LibraryForm artworks={await listAllMine(user.id)} library={library} />
    </PageTransition>
  );
}
