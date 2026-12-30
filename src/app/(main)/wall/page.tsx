import type { Metadata } from "next";
import { PlusIcon } from "@/components/icons";
import { PageTransition } from "@/components/page-transition";
import { CreateWallButton } from "@/components/wall/create-wall-button";
import { ExhibitionList } from "@/components/wall/exhibition-list";
import { listLibraries } from "@/lib/libraries";
import { requireUser } from "@/lib/session";
import { listExhibitions } from "@/lib/walls";

export const metadata: Metadata = { title: "전시" };

export default async function ExhibitionsPage() {
  const user = await requireUser();
  const [exhibitions, libraries] = await Promise.all([
    listExhibitions(user.id, user.publicId),
    listLibraries(user.id, user.publicId),
  ]);
  return (
    <PageTransition>
      <div className="flex items-start justify-between">
        <h1 className="large-title px-1">전시</h1>
        <CreateWallButton libraryId={null} aria-label="전시 만들기" className="btn-round text-accent"><PlusIcon /></CreateWallButton>
      </div>
      <ExhibitionList exhibitions={exhibitions} libraries={libraries.map(({ id, title }) => ({ id, title }))} canEdit />
    </PageTransition>
  );
}
