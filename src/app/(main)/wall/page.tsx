import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/notice";
import { PageTransition } from "@/components/page-transition";
import { WallView } from "@/components/wall/wall-view";
import { requireUser } from "@/lib/session";
import { findWall } from "@/lib/walls";

export const metadata: Metadata = { title: "전시" };

export default async function WallPage() {
  const user = await requireUser();
  const wall = await findWall(user.id, user.publicId);
  const edit = (label: string) => <Link href="/wall/edit" transitionTypes={["push"]} className="btn-primary">{label}</Link>;
  return (
    <PageTransition>
      <div className="mb-5 flex min-h-11 items-center justify-between">
        <h1 className="text-2xl font-bold">내 아트월</h1>
        {wall?.wall.items.length ? edit("편집") : null}
      </div>
      {wall?.wall.items.length ? (
        <WallView {...wall} />
      ) : (
        <Notice title="아직 비어 있는 벽이에요">
          <p className="mb-4">올린 그림을 골라 원하는 자리에 걸어 보세요.</p>
          {edit("그림 걸기")}
        </Notice>
      )}
    </PageTransition>
  );
}
