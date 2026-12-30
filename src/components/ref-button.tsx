"use client";

import { useRef, useState } from "react";
import type { ArtRef } from "@/lib/types";

/** 그림을 가리지 않게 그림 아래 오른쪽에 놓는 버튼. 누르면 레퍼런스를 옆으로 넘겨 본다. 레퍼런스가 없으면 아무것도 그리지 않는다. */
export function RefButton({ artworkId, refs, isPrivate }: { artworkId: string; refs: ArtRef[]; isPrivate: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  if (!refs.length) return null;

  const show = (next: number) => strip.current?.scrollTo({ left: next * strip.current.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const arrow = "press absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white disabled:opacity-30 pointer-fine:flex";
  return (
    <>
      <button
        type="button" aria-haspopup="dialog" onClick={() => { setOpen(true); setIndex(0); dialog.current?.showModal(); strip.current?.scrollTo({ left: 0 }); }}
        className="press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-fill px-4 text-sm font-medium"
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h10A1.5 1.5 0 0 1 17 7.5v10a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 4 17.5zM8 3h10.5A2.5 2.5 0 0 1 21 5.5V16M4 16l4-4 3 3 2-2 4 4" />
        </svg>
        레퍼런스 <span className="tabular-nums">{refs.length}</span>
        {isPrivate && (
          <svg viewBox="0 0 24 24" className="size-4 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="나만 보기">
            <path d="M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11" />
          </svg>
        )}
      </button>
      <dialog
        ref={dialog} aria-label="레퍼런스" onClose={() => setOpen(false)} className="refs-dialog m-0 h-dvh max-h-none w-screen max-w-none bg-[#151918] p-0 text-white"
        onKeyDown={(e) => { if (e.key === "ArrowRight") show(index + 1); if (e.key === "ArrowLeft") show(index - 1); }}
      >
        <div className="relative flex h-full flex-col pt-[env(safe-area-inset-top)] pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="flex h-15 shrink-0 items-center justify-between pr-3 pl-5">
            <p className="font-semibold">레퍼런스 <span className="ml-1 font-normal text-white/70 tabular-nums" role="status">{index + 1} / {refs.length}</span>{isPrivate && <span className="ml-2 text-sm font-normal text-white/70">나만 보기</span>}</p>
            <button autoFocus aria-label="레퍼런스 닫기" onClick={() => dialog.current?.close()} className="press flex size-11 items-center justify-center rounded-full bg-white/15">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <ul
            ref={strip} data-testid="refs" className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overscroll-contain"
            onScroll={(e) => setIndex(Math.min(refs.length - 1, Math.max(0, Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))))}
          >
            {refs.map((ref, i) => (
              <li key={ref.id} className="flex size-full shrink-0 snap-center items-center justify-center p-3">
                {/* 열었을 때만 받는다 */}
                {/* eslint-disable-next-line @next/next/no-img-element -- 권한을 확인하는 주소 */}
                {open && <img src={`/img/${artworkId}/ref/${ref.id}`} alt={`레퍼런스 ${i + 1}`} width={ref.width} height={ref.height} className="max-h-full w-auto max-w-full rounded-md object-contain" />}
              </li>
            ))}
          </ul>
          {refs.length > 1 && (
            <>
              <button aria-label="이전 레퍼런스" className={`${arrow} left-4`} disabled={index === 0} onClick={() => show(index - 1)}><Chevron d="m15 5-7 7 7 7" /></button>
              <button aria-label="다음 레퍼런스" className={`${arrow} right-4`} disabled={index === refs.length - 1} onClick={() => show(index + 1)}><Chevron d="m9 5 7 7-7 7" /></button>
              <div aria-hidden className="mt-3 flex shrink-0 justify-center gap-1.5">
                {refs.map((r, i) => <span key={r.id} className={`h-1.5 rounded-full bg-white transition-[width,opacity] duration-300 ease-ios ${i === index ? "w-5" : "w-1.5 opacity-40"}`} />)}
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}

const Chevron = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
