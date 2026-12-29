import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WallEditorLoader } from "@/components/wall/wall-editor-loader";
import { listAllMine } from "@/lib/artworks";
import { findLibrary } from "@/lib/libraries";
import { requireUser } from "@/lib/session";
import { findExhibition } from "@/lib/walls";

export const metadata: Metadata = { title: "전시 수정" };

export default async function EditWallPage({ params }: PageProps<"/wall/[id]/edit">) {
  const user = await requireUser();
  const exhibition = await findExhibition(user.id, (await params).id);
  if (!exhibition?.isMine) notFound();
  const { id, wall, artworks: hung, library } = exhibition;
  let artworks;
  if (library) {
    // 라이브러리에서 빠졌어도 이미 걸린 그림은 벽에 남겨 둔다
    const inLibrary = (await findLibrary(user.id, library.id))?.artworks ?? [];
    const ids = new Set(inLibrary.map((a) => a.id));
    artworks = [...inLibrary, ...hung.filter((a) => !ids.has(a.id))];
  } else artworks = await listAllMine(user.id);
  return <WallEditorLoader key={id} id={id} initial={wall} artworks={artworks} />;
}
