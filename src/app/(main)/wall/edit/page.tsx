import type { Metadata } from "next";
import { WallEditorLoader } from "@/components/wall/wall-editor-loader";
import { listAllMine } from "@/lib/artworks";
import { requireUser } from "@/lib/session";
import { findWall } from "@/lib/walls";

export const metadata: Metadata = { title: "아트월 편집" };

export default async function EditWallPage() {
  const user = await requireUser();
  const [found, artworks] = await Promise.all([findWall(user.id, user.publicId), listAllMine(user.id)]);
  return <WallEditorLoader initial={found?.wall ?? null} artworks={artworks} />;
}
