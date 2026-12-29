"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import type { ArtworkFilter } from "@/lib/artworks";
import { entries, MEDIA, SIZES, SUBJECTS } from "@/lib/catalog";
import { STILL } from "@/lib/transitions";
import { Chip } from "./info-fields";

const GROUPS = [
  { key: "subject", label: "대상", options: entries(SUBJECTS) },
  { key: "medium", label: "재료", options: entries(MEDIA) },
  { key: "size", label: "크기", options: entries(SIZES).map(([k, v]) => [k, v.label] as const) },
] as const;

export function ExploreFilters({ filter }: { filter: ArtworkFilter }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // 결과를 기다리지 않고 누른 칩이 바로 바뀐다
  const [selected, setSelected] = useOptimistic<Record<string, string[]>>({ subject: filter.subjects, medium: filter.media, size: filter.sizes });
  const count = Object.values(selected).flat().length;

  const apply = (next: Record<string, string[]>) =>
    startTransition(() => {
      setSelected(next);
      const query = new URLSearchParams(Object.entries(next).flatMap(([k, values]) => values.map((v) => [k, v])));
      router.replace(`/explore?${query}`, { scroll: false, transitionTypes: STILL });
    });

  return (
    <div className="my-5 space-y-2" aria-busy={pending}>
      {GROUPS.map(({ key, label, options }) => (
        <div key={key} role="group" aria-label={label} className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <span className="w-9 shrink-0 text-sm text-muted">{label}</span>
          {options.map(([value, name]) => {
            const active = selected[key].includes(value);
            return (
              <Chip key={value} active={active} onClick={() => apply({ ...selected, [key]: active ? selected[key].filter((v) => v !== value) : [...selected[key], value] })}>{name}</Chip>
            );
          })}
        </div>
      ))}
      {count > 0 && (
        <button className="press min-h-11 text-sm font-medium text-accent" onClick={() => apply({ subject: [], medium: [], size: [] })}>선택 {count}개 지우기</button>
      )}
    </div>
  );
}
