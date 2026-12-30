import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArtworkForm } from "@/components/artwork-form";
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
      <div className="mx-auto -mt-[calc(1rem+env(safe-area-inset-top))] max-w-xl md:-mt-6">
        <ArtworkForm artwork={artwork} refs={artwork.refs} steps={artwork.steps} />
      </div>
    </PageTransition>
  );
}
