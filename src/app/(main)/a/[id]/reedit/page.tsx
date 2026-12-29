import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackButton } from "@/components/back-button";
import { PageTransition } from "@/components/page-transition";
import { ReeditFlow } from "@/components/upload/reedit-flow";
import { findArtwork, findEditParams } from "@/lib/artworks";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "그림 다시 편집" };

export default async function ReeditPage({ params }: PageProps<"/a/[id]/reedit">) {
  const user = await requireUser();
  const artwork = await findArtwork(user.id, (await params).id);
  if (!artwork?.isMine) notFound();
  return (
    <PageTransition>
      <div className="mx-auto max-w-xl">
        <BackButton />
        <h1 className="mb-5 text-2xl font-bold">다시 편집</h1>
        <ReeditFlow id={artwork.id} savedParams={await findEditParams(user.id, artwork.id)} savedBorder={artwork.border} />
      </div>
    </PageTransition>
  );
}
