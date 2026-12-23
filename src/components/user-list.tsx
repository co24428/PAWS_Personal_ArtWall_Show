import Link from "next/link";
import type { Uploader } from "@/lib/artworks";
import { Avatar } from "./avatar";

/** 폰에서는 가로로 넘기고, row면 넓은 화면에서 세로로 쌓는다. */
export function UserList({ users, sidebar }: { users: Uploader[]; sidebar?: boolean }) {
  return (
    <ul className={sidebar ? "no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0" : "divide-y divide-line"}>
      {users.map((user) => (
        <li key={user.publicId} className="shrink-0">
          <Link
            href={`/u/${user.publicId}`} transitionTypes={["push"]}
            className={`press flex items-center rounded-xl ${sidebar ? "w-19 flex-col gap-1.5 p-1 text-center lg:w-auto lg:flex-row lg:gap-3 lg:p-2 lg:text-left" : "gap-3 py-2.5"}`}
          >
            <Avatar nickname={user.nickname} className="size-14 text-xl lg:size-11 lg:text-lg" />
            <span className="w-full min-w-0">
              <span className="block truncate text-sm font-medium">{user.nickname}</span>
              <span className={`truncate text-sm text-muted ${sidebar ? "hidden lg:block" : "block"}`}>@{user.publicId}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
