import type { Metadata } from "next";
import { AvatarEditor } from "@/components/avatar-editor";
import { BackLink } from "@/components/back-link";
import { PageTransition } from "@/components/page-transition";
import { ProfileForm } from "@/components/profile-form";
import { TopBar } from "@/components/top-bar";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "프로필 편집" };

export default async function EditProfilePage() {
  const { nickname, bio, link, publicId, avatar } = await requireUser();
  return (
    <PageTransition>
      <div className="mx-auto -mt-[calc(1rem+env(safe-area-inset-top))] max-w-md md:-mt-6">
        <TopBar left={<BackLink href="/me" />} title="프로필 편집" />
        <AvatarEditor person={{ publicId, nickname, avatar }} />
        <ProfileForm initial={{ nickname, bio, link }} />
      </div>
    </PageTransition>
  );
}
