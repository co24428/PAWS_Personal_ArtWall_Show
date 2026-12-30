import Link from "next/link";
import type { Person } from "@/lib/types";
import { Avatar } from "./avatar";

/** 동그란 사진과 이름이 가로로 늘어선 사람 목록 */
export function UserList({ users }: { users: Person[] }) {
  return (
    <ul className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-5">
      {users.map((user) => (
        <li key={user.publicId} className="shrink-0">
          <Link href={`/u/${user.publicId}`} transitionTypes={["push"]} aria-label={`${user.nickname} @${user.publicId}`} className="press flex w-17 flex-col items-center gap-1.5 text-center text-sm">
            <Avatar person={user} className="size-16 text-2xl" />
            <span className="w-full truncate">{user.nickname}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
