import type { ReactNode } from "react";
import type { Profile } from "@/lib/profile";
import { Avatar } from "./avatar";

export function ProfileHeader({ profile, count, actions }: { profile: Profile; count: number; actions?: ReactNode }) {
  return (
    <header className="flex gap-4 pb-6 sm:gap-8">
      <Avatar nickname={profile.nickname} className="size-20 text-3xl sm:size-28 sm:text-4xl" />
      <div className="min-w-0 flex-1">
        <h1 className="text-xl font-bold sm:text-2xl">{profile.nickname}</h1>
        <p className="text-sm text-muted">@{profile.publicId}<span className="mx-1.5">·</span>그림 {count}</p>
        {profile.bio && <p className="mt-3 whitespace-pre-line">{profile.bio}</p>}
        {profile.link && (
          <a href={profile.link} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 block text-sm font-medium text-accent hover:underline">
            {profile.link.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </a>
        )}
        {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}
