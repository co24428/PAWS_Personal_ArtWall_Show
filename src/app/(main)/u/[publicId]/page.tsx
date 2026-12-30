import Link from "next/link";
import { notFound } from "next/navigation";
import { BackButton } from "@/components/back-button";
import { ArtworkGrid } from "@/components/artwork-grid";
import { CalendarIcon } from "@/components/icons";
import { LibraryList } from "@/components/library-list";
import { Notice } from "@/components/notice";
import { PageTransition } from "@/components/page-transition";
import { ProfileHeader } from "@/components/profile-header";
import { ProfileTabs } from "@/components/profile-tabs";
import { ExhibitionList } from "@/components/wall/exhibition-list";
import { countArtworks, listArtworks } from "@/lib/artworks";
import { listLibraries } from "@/lib/libraries";
import { findProfile } from "@/lib/profile";
import { requireUser } from "@/lib/session";
import { listExhibitions } from "@/lib/walls";

export default async function UserPage({ params }: PageProps<"/u/[publicId]">) {
  const viewer = await requireUser();
  const profile = await findProfile((await params).publicId);
  if (!profile) notFound();
  const [page, count, exhibitions, libraries, reposts] = await Promise.all([
    listArtworks(viewer.id, { ownerPublicId: profile.publicId }),
    countArtworks(viewer.id, profile.publicId),
    listExhibitions(viewer.id, profile.publicId),
    listLibraries(viewer.id, profile.publicId),
    listArtworks(viewer.id, { reactedBy: { publicId: profile.publicId, kind: "repost" } }),
  ]);
  return (
    <PageTransition>
      <ProfileHeader profile={profile} count={count} left={<BackButton />}
        right={<Link href={`/u/${profile.publicId}/calendar`} transitionTypes={["push"]} aria-label="그림 달력" className="btn-round text-accent"><CalendarIcon /></Link>}
      />
      <ProfileTabs
        tabs={[
          {
            key: "artworks", label: "그림",
            content: page.items.length ? <ArtworkGrid initial={page} query={`user=${profile.publicId}`} /> : <Notice title="아직 올린 그림이 없어요" />,
          },
          { key: "libraries", label: "라이브러리", content: <LibraryList libraries={libraries} /> },
          { key: "wall", label: "전시", content: exhibitions.length ? <ExhibitionList exhibitions={exhibitions} libraries={libraries.map(({ id, title }) => ({ id, title }))} /> : <Notice title="아직 전시가 없어요" /> },
          {
            key: "reposts", label: "리포스트",
            content: reposts.items.length ? <ArtworkGrid initial={reposts} query={`reposts=${profile.publicId}`} /> : <Notice title="아직 리포스트한 그림이 없어요" />,
          },
        ]}
      />
    </PageTransition>
  );
}
