"use client";

import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { CATEGORY_GROUPS, hasCategories, NO_CATEGORIES, type Categories } from "@/lib/catalog";
import { STILL } from "@/lib/transitions";
import { FilterSheet } from "./filter-sheet";
import { DownIcon, SearchIcon } from "./icons";

const toQuery = (filter: Categories, q: string) => {
  const params = new URLSearchParams(CATEGORY_GROUPS.flatMap(({ key, param }) => filter[key].map((v) => [param, v])));
  if (q) params.set("q", q);
  return params.toString();
};

/** 사람 찾기와 카테고리 필터. 입력을 멈추면 바로 찾고, 상태는 주소에 남긴다. */
export function ExploreControls({ filter, query }: { filter: Categories; query: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(filter);
  const [text, setText] = useState(query);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (next: Categories, q: string) => {
    clearTimeout(timer.current);
    startTransition(() => {
      setSelected(next);
      router.replace(`/explore?${toQuery(next, q.trim())}`, { scroll: false, transitionTypes: STILL });
    });
  };

  return (
    <div aria-busy={pending}>
      <form role="search" className="mt-3 mb-3.5 flex h-11 items-center gap-2 rounded-full bg-fill px-3.5 text-muted focus-within:outline-3 focus-within:outline-[#6fa593]" onSubmit={(e) => { e.preventDefault(); go(selected, text); }}>
        <SearchIcon />
        <input
          type="search" aria-label="공개 ID나 닉네임으로 사람 찾기" placeholder="공개 ID나 닉네임" value={text} autoCapitalize="none" autoCorrect="off" enterKeyHint="search"
          className="h-10 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted"
          onChange={(e) => {
            const next = e.target.value;
            setText(next);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => go(selected, next), 350);
          }}
          // 바로 사람이나 그림을 누르면, 늦게 도는 검색이 그 이동을 덮지 않게 먼저 끝낸다
          onBlur={() => { if (text.trim() !== query) go(selected, text); }}
        />
      </form>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="카테고리">
        {CATEGORY_GROUPS.map(({ key, label, options }) => {
          const names = options.filter(([value]) => (selected[key] as string[]).includes(value)).map(([, name]) => name);
          return (
            <button
              key={key} aria-haspopup="dialog" onClick={() => setOpen(true)}
              className={`press flex h-9.5 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.9375rem] font-medium ${names.length ? "bg-accent text-white" : "bg-fill"}`}
            >{names.join(", ") || label}<DownIcon /></button>
          );
        })}
        {hasCategories(selected) && <button className="btn-text min-h-9.5 shrink-0 px-2 text-[0.9375rem]" onClick={() => go(NO_CATEGORIES, text)}>지우기</button>}
      </div>
      <FilterSheet open={open} groups={["subjects", "media", "sizes"]} value={selected} onChange={(next) => go(next, text)} onClose={() => setOpen(false)} />
    </div>
  );
}
