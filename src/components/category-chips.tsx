"use client";

import { cleanCategories, type Categories } from "@/lib/catalog";
import { Chip } from "./chip";
import { toggle } from "./info-fields";

/** 한 분류의 칩 목록. count를 주면 그림 수를 보여 주고, 0장이면 고를 수 없다. */
export function CategoryChips({ groupKey, options, value, onChange, count, light }: {
  groupKey: keyof Categories; options: readonly (readonly [string, string])[]; value: Categories;
  onChange: (value: Categories) => void; count?: (only: Categories) => number; light?: boolean;
}) {
  const selected: string[] = value[groupKey];
  return options.map(([key, name]) => {
    const active = selected.includes(key);
    const n = count?.(cleanCategories({ [groupKey]: [key] }));
    return (
      <Chip key={key} active={active} light={light} disabled={n === 0 && !active} onClick={() => onChange(cleanCategories({ ...value, [groupKey]: toggle(selected, key) }))}>
        {name}{n !== undefined && <span className="ml-1 font-normal opacity-75">{n}</span>}
      </Chip>
    );
  });
}
