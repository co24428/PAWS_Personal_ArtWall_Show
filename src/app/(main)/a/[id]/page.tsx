import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, ViewTransition } from "react";
import { ArtImage } from "@/components/art-image";
import { BackButton } from "@/components/back-button";
import { Avatar } from "@/components/avatar";
import { DeleteArtwork } from "@/components/delete-artwork";
import { PageTransition } from "@/components/page-transition";
import { findArtwork } from "@/lib/artworks";
import { MEDIA, SIZES, SUBJECTS } from "@/lib/catalog";
import { requireUser } from "@/lib/session";
import { MORPH, STILL } from "@/lib/transitions";

const load = cache(async (id: string) => findArtwork((await requireUser()).id, id));

export async function generateMetadata({ params }: PageProps<"/a/[id]">): Promise<Metadata> {
  const artwork = await load((await params).id);
  return { title: artwork ? artwork.title || "제목 없는 그림" : "찾을 수 없는 그림" };
}

export default async function ArtworkPage({ params }: PageProps<"/a/[id]">) {
  const artwork = await load((await params).id);
  if (!artwork) notFound();
  const { sizeType, widthMm, heightMm, imgWidth, imgHeight, owner } = artwork;

  // 정해진 크기는 그림 방향에 맞춰 가로·세로를 바꿔 보여 준다
  const flip = sizeType !== "custom" && imgWidth > imgHeight;
  const [w, h] = flip ? [heightMm, widthMm] : [widthMm, heightMm];
  const tag = "press rounded-full bg-fill px-3.5 py-2 text-sm font-medium";
  return (
    <PageTransition>
      <BackButton />
      <article className="grid gap-6 md:grid-cols-[1fr_17rem] md:gap-10">
        <div className="flex items-start justify-center">
          <div style={{ width: `min(100%, calc(74dvh * ${imgWidth / imgHeight}))` }}>
            <ViewTransition name={`art-${artwork.id}`} share={MORPH} default="none">
              <ArtImage artwork={artwork} kind="image" className="shadow-lg" />
            </ViewTransition>
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold">{artwork.title || "제목 없는 그림"}</h1>
          <Link href={artwork.isMine ? "/me" : `/u/${owner.publicId}`} className="press mt-3 inline-flex min-h-11 items-center gap-2.5">
            <Avatar nickname={owner.nickname} className="size-9" />
            <span className="font-medium">{owner.nickname}</span>
          </Link>
          {artwork.description && <p className="mt-4 whitespace-pre-line">{artwork.description}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/explore?subject=${artwork.subject}`} transitionTypes={STILL} className={tag}>{SUBJECTS[artwork.subject]}</Link>
            {artwork.media.map((m) => <Link key={m} href={`/explore?medium=${m}`} transitionTypes={STILL} className={tag}>{MEDIA[m]}</Link>)}
            {sizeType && (
              <Link href={`/explore?size=${sizeType}`} transitionTypes={STILL} className={tag}>
                {sizeType === "custom" ? "" : `${SIZES[sizeType].label} `}{w}×{h}mm
              </Link>
            )}
          </div>
          <p className="mt-5 text-sm text-muted">
            {new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" }).format(new Date(artwork.createdAt))}
            {!artwork.isPublic && " · 비공개"}
          </p>
          {artwork.isMine && (
            <div className="mt-6 flex gap-2">
              <Link href={`/a/${artwork.id}/edit`} transitionTypes={["push"]} className="btn-quiet">수정</Link>
              <DeleteArtwork id={artwork.id} />
            </div>
          )}
        </div>
      </article>
    </PageTransition>
  );
}
