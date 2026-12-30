import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { deleteLibrary } from "@/app/actions";
import { ArtworkGrid } from "@/components/artwork-grid";
import { BackButton } from "@/components/back-button";
import { DeleteButton } from "@/components/delete-button";
import { Menu } from "@/components/menu";
import { Notice } from "@/components/notice";
import { PageTransition } from "@/components/page-transition";
import { CreateWallButton } from "@/components/wall/create-wall-button";
import { ExhibitionRow } from "@/components/wall/exhibition-list";
import { categoriesName } from "@/lib/catalog";
import { findLibrary } from "@/lib/libraries";
import { requireUser } from "@/lib/session";
import { listExhibitions } from "@/lib/walls";

const load = cache(async (id: string) => findLibrary((await requireUser()).id, id));

export async function generateMetadata({ params }: PageProps<"/l/[id]">): Promise<Metadata> {
  return { title: (await load((await params).id))?.title ?? "찾을 수 없는 라이브러리" };
}

export default async function LibraryPage({ params }: PageProps<"/l/[id]">) {
  const library = await load((await params).id);
  if (!library) notFound();
  const { id, title, artworks, owner, isMine, isPublic } = library;
  const exhibitions = await listExhibitions((await requireUser()).id, owner.publicId, id);
  return (
    <PageTransition>
      <div className="flex justify-between">
        <BackButton />
        {isMine && (
          <Menu>
            <Link href={`/l/${id}/edit`} transitionTypes={["up"]} className="menu-item">수정</Link>
            <DeleteButton
              action={deleteLibrary.bind(null, id)} backTo="/me?tab=libraries"
              title="이 라이브러리를 삭제할까요?" body="묶음만 사라지고 그림과 전시는 그대로 남아요."
            />
          </Menu>
        )}
      </div>
      <h1 className="mt-3.5 px-1 text-[2.125rem] leading-10.5 font-bold">{title}</h1>
      <p className="mt-0.5 mb-5.5 px-1 text-base text-muted">
        {artworks.length}장 · {categoriesName(library.categories) || "자유"}{!isPublic && " · 비공개"}
        {!isMine && <> · <Link href={`/u/${owner.publicId}`} transitionTypes={["push"]} className="text-accent">{owner.nickname}</Link></>}
      </p>
      {artworks.length ? <ArtworkGrid initial={{ items: artworks, nextCursor: null }} query={`library=${id}`} /> : <Notice title="담긴 그림이 없어요" />}
      {isMine && artworks.length > 0 && <CreateWallButton libraryId={id} title={title} className="btn-primary mx-auto mt-7.5 h-13 w-full max-w-md text-[1.0625rem]">이 그림들로 전시 만들기</CreateWallButton>}
      {exhibitions.length > 0 && (
        <section className="mt-8" aria-labelledby="exhibitions">
          <h2 id="exhibitions" className="mb-3 px-1 text-[1.375rem] font-bold">전시</h2>
          <ExhibitionRow exhibitions={exhibitions} />
        </section>
      )}
    </PageTransition>
  );
}
