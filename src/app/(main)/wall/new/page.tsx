import type { Metadata } from "next";
import { BackButton } from "@/components/back-button";
import { PageTransition } from "@/components/page-transition";
import { WallCreate } from "@/components/wall/wall-create";
import { countArtworks } from "@/lib/artworks";
import { listLibraries } from "@/lib/libraries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "전시 만들기" };

export default async function NewWallPage({ searchParams }: PageProps<"/wall/new">) {
  const user = await requireUser();
  const [{ library }, count, libraries] = await Promise.all([
    searchParams, countArtworks(user.id, user.publicId), listLibraries(user.id, user.publicId),
  ]);
  const choices = [{ id: null, title: "모든 그림", count }, ...libraries.map(({ id, title, count }) => ({ id, title, count }))];
  return (
    <PageTransition>
      <div className="mx-auto max-w-md">
        <BackButton />
        <h1 className="mb-6 text-2xl font-bold">전시 만들기</h1>
        <WallCreate choices={choices} initial={typeof library === "string" ? library : null} />
      </div>
    </PageTransition>
  );
}
