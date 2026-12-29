"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { CATEGORY_GROUPS, NO_CATEGORIES, type Categories } from "@/lib/catalog";
import { STILL } from "@/lib/transitions";
import { CategoryChips } from "./category-chips";

export function ExploreFilters({ filter }: { filter: Categories }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // 결과를 기다리지 않고 누른 칩이 바로 바뀐다
  const [selected, setSelected] = useOptimistic(filter);
  const count = Object.values(selected).flat().length;

  const apply = (next: Categories) =>
    startTransition(() => {
      setSelected(next);
      const query = new URLSearchParams(CATEGORY_GROUPS.flatMap(({ key, param }) => next[key].map((v) => [param, v])));
      router.replace(`/explore?${query}`, { scroll: false, transitionTypes: STILL });
    });

  return (
    <div className="my-5 space-y-2" aria-busy={pending}>
      {CATEGORY_GROUPS.map(({ key, label, options }) => (
        <div key={key} role="group" aria-label={label} className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <span className="w-9 shrink-0 text-sm text-muted">{label}</span>
          <CategoryChips groupKey={key} options={options} value={selected} onChange={apply} />
        </div>
      ))}
      {count > 0 && (
        <button className="press min-h-11 text-sm font-medium text-accent" onClick={() => apply(NO_CATEGORIES)}>선택 {count}개 지우기</button>
      )}
    </div>
  );
}
