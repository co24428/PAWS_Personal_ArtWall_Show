"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MoreIcon } from "./icons";

/** 오른쪽 위의 더 보기 버튼과 작은 메뉴. 항목은 menu-item 클래스를 쓴 버튼이나 링크. */
export function Menu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={root} className="relative z-20 shrink-0">
      <button ref={button} className="btn-round" aria-label="더 보기" aria-expanded={open} onClick={() => setOpen((o) => !o)}><MoreIcon /></button>
      {/* 항목이 여는 확인창이 메뉴와 함께 사라지지 않도록 지우지 않고 숨긴다 */}
      <div
        className={`glass absolute top-12.5 right-0 w-57.5 origin-[90%_0] rounded-[26px] bg-white/90 py-2 ${open ? "animate-[pop_300ms_var(--ease-spring)]" : "invisible"}`}
        onClick={() => setOpen(false)}
      >
        {children}
      </div>
    </div>
  );
}
