"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { STILL } from "@/lib/transitions";

export function UserSearch({ query }: { query: string }) {
  const router = useRouter();
  return (
    <form
      action="/explore" role="search" className="flex items-center gap-2" key={query}
      onSubmit={(e) => {
        e.preventDefault();
        const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
        router.push(q ? `/explore?${new URLSearchParams({ q })}` : "/explore", { transitionTypes: STILL });
      }}
    >
      <input type="search" name="q" aria-label="유저 검색" placeholder="공개 ID나 닉네임으로 유저 검색" defaultValue={query} className="input min-h-11 rounded-full" autoCapitalize="none" autoCorrect="off" enterKeyHint="search" />
      {query ? <Link href="/explore" transitionTypes={STILL} className="press min-h-11 shrink-0 content-center px-2 font-medium text-accent">취소</Link> : <button className="btn-quiet">검색</button>}
    </form>
  );
}
