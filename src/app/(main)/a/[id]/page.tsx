import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, ViewTransition } from "react";
import { deleteArtwork } from "@/app/actions";
import { ArtImage } from "@/components/art-image";
import { BackButton } from "@/components/back-button";
import { Avatar } from "@/components/avatar";
import { DeleteButton } from "@/components/delete-button";
import { PageTransition } from "@/components/page-transition";
import { RefButton } from "@/components/ref-button";
import { ReactionBar } from "@/components/reaction-bar";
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
          <div style={{ width: `min(100%, calc(min(74dvh, 100dvh - 13.5rem) * ${imgWidth / imgHeight}))` }}>
            <ViewTransition name={`art-${artwork.id}`} share={MORPH} default="none">
              <ArtImage artwork={artwork} kind="image" className="shadow-lg" />
            </ViewTransition>
            {artwork.refs.length > 0 && <div className="mt-3 flex justify-end"><RefButton artworkId={artwork.id} refs={artwork.refs} isPrivate={artwork.refsPrivate} /></div>}
          </div>
        </div>
        <div>
          <h1 className="text-2xl font-bold">{artwork.title || "제목 없는 그림"}</h1>
          <Link href={artwork.isMine ? "/me" : `/u/${owner.publicId}`} className="press mt-3 inline-flex min-h-11 items-center gap-2.5">
            <Avatar person={owner} className="size-9" />
            <span className="font-medium">{owner.nickname}</span>
          </Link>
          {artwork.description && <p className="mt-4 whitespace-pre-line">{artwork.description}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            {artwork.subjects.map((s) => <Link key={s} href={`/explore?subject=${s}`} transitionTypes={STILL} className={tag}>{SUBJECTS[s]}</Link>)}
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
          <div className="mt-5">
            <ReactionBar artworkId={artwork.id} initial={artwork.reactions} isMine={artwork.isMine} refresh />
          </div>
          {artwork.isMine && (
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href={`/a/${artwork.id}/reedit`} transitionTypes={["push"]} className="btn-quiet">다시 편집</Link>
              <Link href={`/a/${artwork.id}/edit`} transitionTypes={["push"]} className="btn-quiet">정보 수정</Link>
              <DeleteButton
                action={deleteArtwork.bind(null, artwork.id)} backTo="/me"
                title="이 그림을 삭제할까요?" body="아트월과 라이브러리에서도 사라지고, 되돌릴 수 없어요."
              />
            </div>
          )}
        </div>
      </article>
    </PageTransition>
  );
}
