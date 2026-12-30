import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { deleteWall } from "@/app/actions";
import { BackLink } from "@/components/back-link";
import { DeleteButton } from "@/components/delete-button";
import { Menu } from "@/components/menu";
import { Notice } from "@/components/notice";
import { PageTransition } from "@/components/page-transition";
import { Guestbook } from "@/components/guestbook/guestbook";
import { WallView } from "@/components/wall/wall-view";
import { listGuestbook } from "@/lib/guestbook";
import { requireUser } from "@/lib/session";
import { findExhibition } from "@/lib/walls";

const load = cache(async (id: string) => findExhibition((await requireUser()).id, id));

export async function generateMetadata({ params }: PageProps<"/wall/[id]">): Promise<Metadata> {
  return { title: (await load((await params).id))?.title ?? "찾을 수 없는 전시" };
}

export default async function WallPage({ params }: PageProps<"/wall/[id]">) {
  const exhibition = await load((await params).id);
  if (!exhibition) notFound();
  const user = await requireUser();
  const entries = await listGuestbook(user.id, exhibition.id);
  const { id, title, isMine, isPublic, library, owner, wall, artworks } = exhibition;
  return (
    <PageTransition>
      <div className="mb-5 grid grid-cols-[2.75rem_1fr_2.75rem] items-center gap-2.5">
        <BackLink href={isMine ? "/wall" : `/u/${owner.publicId}?tab=wall`} label={isMine ? "전시 목록으로" : `${owner.nickname} 페이지로`} />
        <div className="min-w-0 text-center">
          <h1 className="truncate text-[1.0625rem] leading-5.5 font-semibold tracking-normal">{title}</h1>
          <p className="truncate text-[0.8125rem] leading-4.5 text-muted">
            {library ? <Link href={`/l/${library.id}`} transitionTypes={["push"]}>{library.title}</Link> : "모든 그림"} · {artworks.length}장{!isPublic && " · 비공개"}
          </p>
        </div>
        {isMine && (
          <Menu>
            <Link href={`/wall/${id}/edit`} transitionTypes={["up"]} className="menu-item">수정</Link>
            <DeleteButton action={deleteWall.bind(null, id)} backTo="/wall" title="이 전시를 삭제할까요?" body="벽만 사라지고 그림과 라이브러리는 그대로 남아요." />
          </Menu>
        )}
      </div>
      {artworks.length ? <WallView wall={wall} artworks={artworks} /> : (
        <Notice title="아직 비어 있는 벽이에요">{isMine && <Link href={`/wall/${id}/edit`} transitionTypes={["up"]} className="btn-primary mt-4">그림 걸기</Link>}</Notice>
      )}
      <Guestbook wallId={id} entries={entries} viewerId={user.publicId} />
    </PageTransition>
  );
}
