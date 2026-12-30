import type { Metadata } from "next";
import { PageTransition } from "@/components/page-transition";
import { UploadFlow } from "@/components/upload/upload-flow";
import { requireUser } from "@/lib/session";
import { parseTopic } from "@/lib/topics";

export const metadata: Metadata = { title: "그림 올리기" };

export default async function UploadPage({ searchParams }: PageProps<"/upload">) {
  await requireUser();
  return (
    <PageTransition>
      <UploadFlow topic={parseTopic((await searchParams).topic)} />
    </PageTransition>
  );
}
