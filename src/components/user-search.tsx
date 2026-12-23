"use client";

import Form from "next/form";
import Link from "next/link";

export function UserSearch({ query }: { query: string }) {
  return (
    <Form action="/explore" role="search" className="flex items-center gap-2" key={query}>
      <input type="search" name="q" aria-label="유저 검색" placeholder="공개 ID나 닉네임으로 유저 검색" defaultValue={query} className="input min-h-11 rounded-full" autoCapitalize="none" autoCorrect="off" enterKeyHint="search" />
      {query ? <Link href="/explore" className="press min-h-11 shrink-0 content-center px-2 font-medium text-accent">취소</Link> : <button className="btn-quiet">검색</button>}
    </Form>
  );
}
