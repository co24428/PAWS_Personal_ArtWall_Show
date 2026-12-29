import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { deleteWall } from "@/app/actions";
import { BackLink } from "@/components/back-link";
import { DeleteButton } from "@/components/delete-button";
import { Notice } from "@/components/notice";
import { PageTransition } from "@/components/page-transition";
import { WallView } from "@/components/wall/wall-view";
import { requireUser } from "@/lib/session";
import { findExhibition } from "@/lib/walls";

const load = cache(async (id: string) => findExhibition((await requireUser()).id, id));

export async function generateMetadata({ params }: PageProps<"/wall/[id]">): Promise<Metadata> {
  return { title: (await load((await params).id))?.title ?? "찾을 수 없는 전시" };
}

export default async function WallPage({ params }: PageProps<"/wall/[id]">) {
  const exhibition = await load((await params).id);
  if (!exhibition) notFound();
  const { id, title, isMine, isPublic, library, owner, wall, artworks } = exhibition;
  return (
    <PageTransition>
      <BackLink href={isMine ? "/wall" : `/u/${owner.publicId}?tab=wall`}>{isMine ? "전시" : owner.nickname}</BackLink>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-muted">
            {library ? <Link href={`/l/${library.id}`} transitionTypes={["push"]} className="font-medium text-ink">{library.title}</Link> : "모든 그림"} · {artworks.length}장{!isPublic && " · 비공개"}
          </p>
        </div>
        {isMine && (
          <div className="flex gap-2">
            <Link href={`/wall/${id}/edit`} transitionTypes={["push"]} className="btn-primary">수정</Link>
            <DeleteButton action={deleteWall.bind(null, id)} backTo="/wall" title="이 전시를 삭제할까요?" body="벽만 사라지고 그림과 라이브러리는 그대로 남아요." />
          </div>
        )}
      </div>
      {artworks.length ? <WallView wall={wall} artworks={artworks} /> : <Notice title="아직 비어 있는 벽이에요">{isMine && "수정을 눌러 그림을 걸어 보세요."}</Notice>}
    </PageTransition>
  );
}
