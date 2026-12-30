import type { Metadata } from "next";
import { ArtworkGrid } from "@/components/artwork-grid";
import { ExploreControls } from "@/components/explore-controls";
import { Notice } from "@/components/notice";
import { PageTransition } from "@/components/page-transition";
import { UserList } from "@/components/user-list";
import { listArtworks, parseFilter, recentUploaders, searchUsers } from "@/lib/artworks";
import { CATEGORY_GROUPS, hasCategories } from "@/lib/catalog";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "탐색" };

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const user = await requireUser();
  const params = new URLSearchParams(
    Object.entries(await searchParams).flatMap(([key, value]) => [value ?? []].flat().map((v) => [key, v])),
  );
  const query = params.get("q")?.trim() ?? "";
  const filter = parseFilter(params);
  const filterQuery = new URLSearchParams(CATEGORY_GROUPS.flatMap(({ key, param }) => filter[key].map((v) => [param, v]))).toString();
  const [page, people] = await Promise.all([listArtworks(user.id, { filter }), query ? searchUsers(query) : recentUploaders(filter)]);
  const heading = "mb-3 px-1 text-xl font-bold";

  return (
    <PageTransition>
      <h1 className="large-title px-1">탐색</h1>
      <ExploreControls filter={filter} query={query} />
      {(query || people.length > 0) && (
        <section className="mt-6" aria-labelledby="people">
          <h2 id="people" className={heading}>{query ? "찾은 사람" : "최근 올린 사람"}</h2>
          {people.length ? <UserList users={people} /> : <p className="px-1 text-base text-muted">&lsquo;{query}&rsquo;에 맞는 사람이 없어요.</p>}
        </section>
      )}
      <section className="mt-6.5" aria-labelledby="artworks">
        <h2 id="artworks" className={heading}>그림</h2>
        {page.items.length ? <ArtworkGrid key={filterQuery} initial={page} query={filterQuery} />
          : <Notice title={hasCategories(filter) ? "고른 조건에 맞는 그림이 아직 없어요" : "아직 공개된 그림이 없어요"} />}
      </section>
    </PageTransition>
  );
}
