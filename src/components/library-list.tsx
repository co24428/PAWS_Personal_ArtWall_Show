import Link from "next/link";
import { categoryName } from "@/lib/catalog";
import type { LibraryCard } from "@/lib/types";
import { ArtImage } from "./art-image";
import { Notice } from "./notice";

export function LibraryList({ libraries, canCreate }: { libraries: LibraryCard[]; canCreate?: boolean }) {
  if (!libraries.length) {
    return (
      <Notice title="아직 라이브러리가 없어요">
        {canCreate && (
          <>
            <p className="mb-4">그림을 카테고리별로, 또는 자유롭게 묶어 보세요.</p>
            <CreateLink />
          </>
        )}
      </Notice>
    );
  }
  return (
    <>
      {canCreate && <div className="mb-5 flex justify-center"><CreateLink /></div>}
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
        {libraries.map((library) => (
          <li key={library.id}>
            <Link href={`/l/${library.id}`} transitionTypes={["push"]} className="press-soft block">
              <Cover library={library} />
              <span className="mt-2 block truncate font-semibold">{library.title}</span>
              <span className="block text-sm text-muted">
                {library.category ? categoryName(library.category) : "자유"} · {library.count}장{!library.isPublic && " · 비공개"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

const CreateLink = () => (
  <Link href="/l/new" transitionTypes={["push"]} className="btn-primary">라이브러리 만들기</Link>
);

/** 네 장이 있으면 2×2로, 아니면 가장 최근 그림 한 장을 크게 보여 준다. */
function Cover({ library: { covers } }: { library: LibraryCard }) {
  const shown = covers.length === 4 ? covers : covers.slice(0, 1);
  return (
    <span className={`grid aspect-square gap-0.5 overflow-hidden rounded-xl bg-fill shadow-sm ${shown.length === 4 ? "grid-cols-2" : ""}`}>
      {shown.map((artwork) => <ArtImage key={artwork.id} artwork={artwork} kind="thumb" square />)}
    </span>
  );
}
