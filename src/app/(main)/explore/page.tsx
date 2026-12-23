import type { Metadata } from "next";
import { ArtworkGrid } from "@/components/artwork-grid";
import { ExploreFilters } from "@/components/explore-filters";
import { Notice } from "@/components/notice";
import { PageTransition } from "@/components/page-transition";
import { UserList } from "@/components/user-list";
import { UserSearch } from "@/components/user-search";
import { listArtworks, parseFilter, recentUploaders, searchUsers } from "@/lib/artworks";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "탐색" };

export default async function ExplorePage({ searchParams }: PageProps<"/explore">) {
  const user = await requireUser();
  const params = new URLSearchParams(
    Object.entries(await searchParams).flatMap(([key, value]) => [value ?? []].flat().map((v) => [key, v])),
  );
  const query = params.get("q")?.trim() ?? "";
  const filter = parseFilter(params);
  const filterQuery = new URLSearchParams([
    ...filter.subjects.map((v) => ["subject", v]), ...filter.media.map((v) => ["medium", v]), ...filter.sizes.map((v) => ["size", v]),
  ]).toString();

  return (
    <PageTransition>
      <h1 className="mb-4 text-2xl font-bold">탐색</h1>
      <UserSearch query={query} />
      {query ? <UserResults query={query} /> : <Artworks viewerId={user.id} filter={filter} query={filterQuery} />}
    </PageTransition>
  );
}

async function UserResults({ query }: { query: string }) {
  const users = await searchUsers(query);
  return (
    <section className="mt-6" aria-label="유저 검색 결과">
      {users.length ? <UserList users={users} /> : <Notice title={`'${query}' 유저를 찾지 못했어요`}>공개 ID나 닉네임을 다시 확인해 주세요.</Notice>}
    </section>
  );
}

async function Artworks({ viewerId, filter, query }: { viewerId: string; filter: ReturnType<typeof parseFilter>; query: string }) {
  const [page, uploaders] = await Promise.all([listArtworks(viewerId, { filter }), recentUploaders(filter)]);
  return (
    <>
      <ExploreFilters filter={filter} />
      <div className="lg:grid lg:grid-cols-[1fr_14rem] lg:gap-8">
        {uploaders.length > 0 && (
          <aside className="mb-5 lg:order-2" aria-labelledby="uploaders">
            <h2 id="uploaders" className="mb-2 text-sm font-medium text-muted">{query ? "이 카테고리에 최근 올린 유저" : "최근 올린 유저"}</h2>
            <UserList users={uploaders} sidebar />
          </aside>
        )}
        <div>
          {page.items.length ? <ArtworkGrid key={query} initial={page} query={query} /> : (
            <Notice title={query ? "조건에 맞는 그림이 없어요" : "아직 공개된 그림이 없어요"}>{query && "카테고리를 줄여 보세요."}</Notice>
          )}
        </div>
      </div>
    </>
  );
}
