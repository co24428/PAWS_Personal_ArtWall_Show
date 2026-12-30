"use client";

import { useEffect, useRef } from "react";
import { CATEGORY_GROUPS, NO_CATEGORIES, type Categories } from "@/lib/catalog";
import { CategoryChips } from "../category-chips";

/** 고르는 즉시 뒤의 그림이 바뀐다. */
export function FilterSheet({ open, value, onChange, onClose }: { open: boolean; value: Categories; onChange: (value: Categories) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="filter-title" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <h2 id="filter-title" className="text-lg font-bold">보고 싶은 그림</h2>
      <div className="mt-4 space-y-5">
        {CATEGORY_GROUPS.filter(({ key }) => key !== "sizes").map(({ key, label, options }) => (
          <div key={key} role="group" aria-label={label}>
            <p className="label">{label}</p>
            <div className="flex flex-wrap gap-2"><CategoryChips groupKey={key} options={options} value={value} onChange={onChange} /></div>
          </div>
        ))}
      </div>
      <div className="mt-6 flex gap-2">
        <button className="btn-quiet" onClick={() => onChange(NO_CATEGORIES)}>모두 보기</button>
        <button className="btn-primary flex-1" onClick={() => ref.current?.close()}>완료</button>
      </div>
    </dialog>
  );
}
