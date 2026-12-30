import type { ReactNode } from "react";
import type { Profile } from "@/lib/profile";
import { Avatar } from "./avatar";

/** 가운데 정렬한 프로필. 양쪽 위에 뒤로 버튼과 메뉴가 놓인다. */
export function ProfileHeader({ profile, count, left, right }: { profile: Profile; count: number; left?: ReactNode; right?: ReactNode }) {
  return (
    <header>
      <div className="flex h-11 justify-between"><div>{left}</div><div>{right}</div></div>
      <div className="-mt-7.5 flex flex-col items-center text-center">
        <Avatar person={profile} className="size-22 text-[2.125rem]" />
        <h1 className="mt-3 text-[1.625rem] leading-8 font-bold">{profile.nickname}</h1>
        <p className="mt-0.5 text-[0.9375rem] text-muted">@{profile.publicId} · 그림 {count}</p>
        {profile.bio && <p className="mt-2.5 max-w-sm text-base whitespace-pre-line">{profile.bio}</p>}
        {profile.link && (
          <a href={profile.link} target="_blank" rel="noopener noreferrer nofollow" className="mt-0.5 text-[0.9375rem] text-accent">
            {profile.link.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </a>
        )}
      </div>
    </header>
  );
}
