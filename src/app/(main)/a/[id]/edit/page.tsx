import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArtworkForm } from "@/components/artwork-form";
import { BackLink } from "@/components/back-link";
import { PageTransition } from "@/components/page-transition";
import { findArtwork } from "@/lib/artworks";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "그림 수정" };

export default async function EditArtworkPage({ params }: PageProps<"/a/[id]/edit">) {
  const user = await requireUser();
  const artwork = await findArtwork(user.id, (await params).id);
  if (!artwork?.isMine) notFound();
  return (
    <PageTransition>
      <div className="mx-auto max-w-xl">
        <BackLink href={`/a/${artwork.id}`}>그림</BackLink>
        <h1 className="mb-6 text-2xl font-bold">그림 수정</h1>
        <ArtworkForm artwork={artwork} />
      </div>
    </PageTransition>
  );
}
