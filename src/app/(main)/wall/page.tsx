import type { Metadata } from "next";
import Link from "next/link";
import { PageTransition } from "@/components/page-transition";
import { ExhibitionList } from "@/components/wall/exhibition-list";
import { listLibraries } from "@/lib/libraries";
import { requireUser } from "@/lib/session";
import { listExhibitions } from "@/lib/walls";

export const metadata: Metadata = { title: "전시" };

export default async function ExhibitionsPage() {
  const user = await requireUser();
  const [exhibitions, libraries] = await Promise.all([
    listExhibitions(user.id, user.publicId),
    listLibraries(user.id, user.publicId),
  ]);
  return (
    <PageTransition>
      <div className="mb-5 flex min-h-11 items-center justify-between">
        <h1 className="text-2xl font-bold">전시</h1>
        <Link href="/wall/new" transitionTypes={["push"]} className="btn-primary">전시 만들기</Link>
      </div>
      <ExhibitionList exhibitions={exhibitions} libraries={libraries.map(({ id, title }) => ({ id, title }))} canEdit />
    </PageTransition>
  );
}
