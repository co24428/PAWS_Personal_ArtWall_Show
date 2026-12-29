"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";
import { MORPH } from "@/lib/transitions";
import type { ArtworkPage } from "@/lib/types";
import { loadGrid, saveGrid } from "@/lib/client/grid-cache";
import { ArtImage } from "./art-image";

/** 최신순 3열 격자. 끝에 가까워지면 다음 묶음을 불러온다. query가 바뀌면 key도 바꿔서 쓴다. */
export function ArtworkGrid({ initial, query }: { initial: ArtworkPage; query: string }) {
  const firstId = initial.items[0]?.id;
  const [more, setMore] = useState<ArtworkPage | null>(() => loadGrid(query, firstId));
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const busy = useRef(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const cursor = more ? more.nextCursor : initial.nextCursor;
  // 첫 묶음은 서버에서 새로 받은 값을 그대로 쓴다. 겹치는 항목은 한 번만 보인다.
  const seen = new Set(initial.items.map((i) => i.id));
  const items = [...initial.items, ...(more?.items.filter((i) => !seen.has(i.id)) ?? [])];

  const load = useCallback(async () => {
    if (!cursor || busy.current) return;
    busy.current = true;
    setStatus("loading");
    try {
      const params = new URLSearchParams(query);
      params.set("cursor", cursor);
      const res = await fetch(`/api/artworks?${params}`);
      if (!res.ok) throw new Error(String(res.status));
      const page: ArtworkPage = await res.json();
      const next = { items: [...(more?.items ?? []), ...page.items], nextCursor: page.nextCursor };
      saveGrid(query, firstId, next);
      setMore(next);
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      busy.current = false;
    }
  }, [cursor, query, more, firstId]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || status === "error") return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && load(), { rootMargin: "600px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [load, status]);

  return (
    <>
      <ul className="-mx-4 grid grid-cols-3 gap-0.5 sm:mx-0 sm:gap-1.5">
        {items.map((artwork) => (
          <li key={artwork.id} className="relative">
            <Link href={`/a/${artwork.id}`} className="press-soft block">
              <ViewTransition name={`art-${artwork.id}`} share={MORPH} default="none">
                <ArtImage artwork={artwork} kind="thumb" square className="sm:rounded-md" />
              </ViewTransition>
              {!artwork.isPublic && (
                <span className="absolute top-1.5 right-1.5 rounded-full bg-ink/75 px-2 py-0.5 text-xs font-medium text-white">비공개</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
      {cursor && (
        <div ref={sentinel} className="flex justify-center py-6">
          <button className="btn-quiet" onClick={load} disabled={status === "loading"}>
            {status === "loading" ? "불러오는 중…" : status === "error" ? "불러오지 못했어요. 다시 시도" : "더 보기"}
          </button>
        </div>
      )}
    </>
  );
}
