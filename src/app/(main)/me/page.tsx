import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions";
import { ArtworkGrid } from "@/components/artwork-grid";
import { LibraryList } from "@/components/library-list";
import { Notice } from "@/components/notice";
import { PageTransition } from "@/components/page-transition";
import { ProfileHeader } from "@/components/profile-header";
import { ProfileTabs } from "@/components/profile-tabs";
import { countArtworks, listArtworks } from "@/lib/artworks";
import { listLibraries } from "@/lib/libraries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "내 그림" };

export default async function MyPage() {
  const user = await requireUser();
  const [page, count, libraries] = await Promise.all([
    listArtworks(user.id, { ownerPublicId: user.publicId }),
    countArtworks(user.id, user.publicId),
    listLibraries(user.id, user.publicId),
  ]);
  return (
    <PageTransition>
      <ProfileHeader
        profile={user} count={count}
        actions={
          <>
            <Link href="/me/edit" transitionTypes={["push"]} className="btn-quiet">프로필 편집</Link>
            <form action={logout}>
              <button className="btn-quiet">로그아웃</button>
            </form>
          </>
        }
      />
      <ProfileTabs
        tabs={[
          {
            key: "artworks", label: "그림",
            content: page.items.length ? (
              <ArtworkGrid initial={page} query={`user=${user.publicId}`} />
            ) : (
              <Notice title="아직 올린 그림이 없어요">
                <Link href="/upload" className="btn-primary mt-4">첫 그림 올리기</Link>
              </Notice>
            ),
          },
          { key: "libraries", label: "라이브러리", content: <LibraryList libraries={libraries} canCreate /> },
        ]}
      />
    </PageTransition>
  );
}
