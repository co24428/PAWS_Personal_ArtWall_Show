import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, ViewTransition } from "react";
import { deleteArtwork } from "@/app/actions";
import { ArtImage } from "@/components/art-image";
import { ArtInfo } from "@/components/art-info";
import { BackButton } from "@/components/back-button";
import { DeleteButton } from "@/components/delete-button";
import { Menu } from "@/components/menu";
import { PageTransition } from "@/components/page-transition";
import { findArtwork } from "@/lib/artworks";
import { requireUser } from "@/lib/session";
import { MORPH } from "@/lib/transitions";

const load = cache(async (id: string) => findArtwork((await requireUser()).id, id));

export async function generateMetadata({ params }: PageProps<"/a/[id]">): Promise<Metadata> {
  const artwork = await load((await params).id);
  return { title: artwork ? artwork.title || "제목 없는 그림" : "찾을 수 없는 그림" };
}

export default async function ArtworkPage({ params }: PageProps<"/a/[id]">) {
  const artwork = await load((await params).id);
  if (!artwork) notFound();
  const { id, imgWidth, imgHeight, isMine, isPublic, description } = artwork;
  return (
    <PageTransition>
      <article className="mx-auto -mb-20 flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col gap-5 md:-mb-4">
        <div className="flex justify-between">
          <BackButton close />
          {isMine && (
            <Menu>
              <Link href={`/a/${id}/reedit`} transitionTypes={["up"]} className="menu-item">다시 편집</Link>
              <Link href={`/a/${id}/edit`} transitionTypes={["push"]} className="menu-item">정보 수정</Link>
              <DeleteButton
                action={deleteArtwork.bind(null, id)} backTo="/me"
                title="이 그림을 삭제할까요?" body="아트월과 라이브러리에서도 사라지고, 되돌릴 수 없어요."
              />
            </Menu>
          )}
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full" style={{ maxWidth: `min(100%, calc(max(16rem, 100dvh - 24rem) * ${imgWidth / imgHeight}))` }}>
            <ViewTransition name={`art-${id}`} share={MORPH} default="none">
              <ArtImage artwork={artwork} kind="image" className="art-shadow-lg rounded-[3px]" />
            </ViewTransition>
          </div>
        </div>
        <ArtInfo item={artwork} reactions={artwork.reactions} heading="h1" refresh />
        {(description || !isPublic) && (
          <div className="space-y-2 text-base">
            {description && <p className="whitespace-pre-line">{description}</p>}
            {!isPublic && <p className="text-sm text-muted">비공개 그림이에요. 나만 볼 수 있어요.</p>}
          </div>
        )}
      </article>
    </PageTransition>
  );
}
