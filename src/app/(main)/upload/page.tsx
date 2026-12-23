import type { Metadata } from "next";
import { PageTransition } from "@/components/page-transition";
import { UploadFlow } from "@/components/upload/upload-flow";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "그림 올리기" };

export default async function UploadPage() {
  await requireUser();
  return (
    <PageTransition>
      <UploadFlow />
    </PageTransition>
  );
}
