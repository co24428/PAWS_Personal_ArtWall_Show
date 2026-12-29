import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { deleteLibrary } from "@/app/actions";
import { ArtworkGrid } from "@/components/artwork-grid";
import { BackButton } from "@/components/back-button";
import { DeleteButton } from "@/components/delete-button";
import { Notice } from "@/components/notice";
import { PageTransition } from "@/components/page-transition";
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
  const { artworks, owner } = library;
  const exhibitions = await listExhibitions((await requireUser()).id, owner.publicId, library.id);
  return (
    <PageTransition>
      <BackButton />
      <h1 className="text-2xl font-bold">{library.title}</h1>
      <p className="mt-1 text-muted">
        {categoriesName(library.categories) || "자유"} · {artworks.length}장{!library.isPublic && " · 비공개"}
        {!library.isMine && <> · <Link href={`/u/${owner.publicId}`} transitionTypes={["push"]} className="font-medium text-ink">{owner.nickname}</Link></>}
      </p>
      {library.isMine && (
        <div className="mt-4 flex gap-2">
          <Link href={`/l/${library.id}/edit`} transitionTypes={["push"]} className="btn-quiet">수정</Link>
          <DeleteButton
            action={deleteLibrary.bind(null, library.id)} backTo="/me?tab=libraries"
            title="이 라이브러리를 삭제할까요?" body="묶음만 사라지고 그림과 전시는 그대로 남아요."
          />
        </div>
      )}
      {(library.isMine || exhibitions.length > 0) && (
        <section className="mt-7" aria-labelledby="exhibitions">
          <h2 id="exhibitions" className="mb-3 text-lg font-semibold">전시</h2>
          <ExhibitionRow exhibitions={exhibitions} createFrom={library.isMine ? library.id : undefined} />
        </section>
      )}
      <div className="mt-7">
        <h2 className="mb-3 text-lg font-semibold">그림</h2>
        {artworks.length ? <ArtworkGrid initial={{ items: artworks, nextCursor: null }} query={`library=${library.id}`} /> : <Notice title="담긴 그림이 없어요" />}
      </div>
    </PageTransition>
  );
}
