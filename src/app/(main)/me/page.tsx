import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions";
import { ArtworkGrid } from "@/components/artwork-grid";
import { CalendarIcon } from "@/components/icons";
import { LibraryList } from "@/components/library-list";
import { Menu } from "@/components/menu";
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
  const [page, count, libraries, reposts, saved] = await Promise.all([
    listArtworks(user.id, { ownerPublicId: user.publicId }),
    countArtworks(user.id, user.publicId),
    listLibraries(user.id, user.publicId),
    listArtworks(user.id, { reactedBy: { publicId: user.publicId, kind: "repost" } }),
    listArtworks(user.id, { reactedBy: { publicId: user.publicId, kind: "save" } }),
  ]);
  return (
    <PageTransition>
      <ProfileHeader
        profile={user} count={count}
        left={<Link href="/me/calendar" transitionTypes={["push"]} aria-label="그림 달력" className="btn-round text-accent"><CalendarIcon /></Link>}
        right={
          <Menu>
            <Link href="/me/edit" transitionTypes={["push"]} className="menu-item">프로필 편집</Link>
            <form action={logout}><button className="menu-item text-danger">로그아웃</button></form>
          </Menu>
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
                <Link href="/upload" transitionTypes={["up"]} className="btn-primary mt-4">첫 그림 올리기</Link>
              </Notice>
            ),
          },
          { key: "libraries", label: "라이브러리", content: <LibraryList libraries={libraries} canCreate /> },
          {
            key: "reposts", label: "리포스트",
            content: reposts.items.length ? <ArtworkGrid initial={reposts} query={`reposts=${user.publicId}`} /> : <Notice title="아직 리포스트한 그림이 없어요">다른 사람의 그림을 리포스트하면 여기에 모이고, 내 페이지에도 보여요.</Notice>,
          },
          {
            key: "saved", label: "관심",
            content: saved.items.length ? <ArtworkGrid initial={saved} query="saved=1" /> : <Notice title="아직 관심 있는 그림이 없어요">관심을 누른 그림이 여기에 모여요. 나만 볼 수 있어요.</Notice>,
          },
        ]}
      />
    </PageTransition>
  );
}
