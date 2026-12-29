import type { Metadata } from "next";
import { AvatarEditor } from "@/components/avatar-editor";
import { BackLink } from "@/components/back-link";
import { PageTransition } from "@/components/page-transition";
import { ProfileForm } from "@/components/profile-form";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "프로필 편집" };

export default async function EditProfilePage() {
  const { nickname, bio, link, publicId, avatar } = await requireUser();
  return (
    <PageTransition>
      <div className="mx-auto max-w-md">
        <BackLink href="/me">내 그림</BackLink>
        <h1 className="mb-6 text-2xl font-bold">프로필 편집</h1>
        <AvatarEditor person={{ publicId, nickname, avatar }} />
        <ProfileForm initial={{ nickname, bio, link }} />
      </div>
    </PageTransition>
  );
}
