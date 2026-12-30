"use client";

import { useEffect, useRef } from "react";
import { CATEGORY_GROUPS, NO_CATEGORIES, type Categories } from "@/lib/catalog";
import { CategoryChips } from "./category-chips";

/** 고르는 즉시 뒤의 그림이 바뀐다. */
export function FilterSheet({ open, groups, value, onChange, onClose }: {
  open: boolean; groups: (keyof Categories)[]; value: Categories; onChange: (value: Categories) => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="filter-title" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="grid h-11 grid-cols-[1fr_auto_1fr] items-center">
        <button className="btn-text justify-self-start" onClick={() => onChange(NO_CATEGORIES)}>모두 보기</button>
        <h2 id="filter-title" className="text-[1.0625rem] font-semibold tracking-normal">보고 싶은 그림</h2>
        <button className="btn-primary min-h-9 justify-self-end px-4" onClick={() => ref.current?.close()}>완료</button>
      </div>
      {CATEGORY_GROUPS.filter(({ key }) => groups.includes(key)).map(({ key, label, options }) => (
        <div key={key} role="group" aria-label={label} className="mt-4">
          <p className="mb-2.5 text-[0.9375rem] font-semibold text-[#5c5c61]">{label}</p>
          <div className="flex flex-wrap gap-2"><CategoryChips groupKey={key} options={options} value={value} onChange={onChange} /></div>
        </div>
      ))}
    </dialog>
  );
}
