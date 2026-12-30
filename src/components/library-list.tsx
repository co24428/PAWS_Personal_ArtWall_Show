import Link from "next/link";
import { categoriesName } from "@/lib/catalog";
import type { LibraryCard } from "@/lib/types";
import { ArtImage } from "./art-image";
import { ChevronIcon } from "./icons";
import { Notice } from "./notice";

export function LibraryList({ libraries, canCreate }: { libraries: LibraryCard[]; canCreate?: boolean }) {
  if (!libraries.length && !canCreate) return <Notice title="아직 라이브러리가 없어요" />;
  return (
    <ul className="card mx-auto max-w-xl divide-y divide-line">
      {libraries.map((library) => (
        <li key={library.id}>
          <Link href={`/l/${library.id}`} transitionTypes={["push"]} className="press-soft flex items-center gap-3.5 px-4 py-3">
            {library.covers[0]
              ? <ArtImage artwork={library.covers[0]} kind="thumb" crop className="w-11 shrink-0 rounded-md" />
              : <span className="aspect-5/7 w-11 shrink-0 rounded-md bg-fill" />}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{library.title}</span>
              <span className="block truncate text-[0.9375rem] text-muted">
                {library.count}장 · {categoriesName(library.categories) || "자유"}{!library.isPublic && " · 비공개"}
              </span>
            </span>
            <span className="text-[#a5a5aa]"><ChevronIcon /></span>
          </Link>
        </li>
      ))}
      {canCreate && <li><Link href="/l/new" transitionTypes={["up"]} className="press-soft block px-4 py-3.75 font-medium text-accent">새 라이브러리</Link></li>}
    </ul>
  );
}
