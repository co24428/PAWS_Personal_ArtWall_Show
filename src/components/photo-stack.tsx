"use client";

import { useRef, useState } from "react";
import { imageSrc } from "@/lib/image-src";
import type { ArtRef, ArtworkThumb } from "@/lib/types";
import { BackIcon, CloseIcon, LockIcon } from "./icons";

type Photo = { id: string; src: string; width: number; height: number; /** 위쪽에 번호 대신 적을 말 */ caption?: string };

const toPhoto = (artworkId: string) => ({ id, width, height }: ArtRef): Photo => ({ id, width, height, src: `/img/${artworkId}/ref/${id}` });

export function RefButton({ artworkId, refs, isPrivate }: { artworkId: string; refs: ArtRef[]; isPrivate: boolean }) {
  return <PhotoStack name="레퍼런스" photos={refs.map(toPhoto(artworkId))} isPrivate={isPrivate} />;
}

/** 스케치부터 차례로 넘기면 마지막에 완성 그림이 나온다. */
export function StepButton({ artwork, steps }: { artwork: Pick<ArtworkThumb, "id" | "rev" | "imgWidth" | "imgHeight">; steps: ArtRef[] }) {
  if (!steps.length) return null;
  const done = { id: "done", src: imageSrc(artwork, "image"), width: artwork.imgWidth, height: artwork.imgHeight, caption: "완성" };
  return <PhotoStack name="과정" photos={[...steps.map(toPhoto(artwork.id)), done]} />;
}

/** 겹쳐 놓은 사진 모양의 버튼. 그림을 가리지 않게 제목 옆에 두고, 누르면 사진을 옆으로 넘겨 본다. 사진이 없으면 아무것도 그리지 않는다. */
function PhotoStack({ name, photos: refs, isPrivate }: { name: string; photos: Photo[]; isPrivate?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  if (!refs.length) return null;
  // 과정은 완성 그림을, 레퍼런스는 첫 장을 맨 위에 놓는다
  const covers = refs.at(-1)?.caption ? [refs[0], refs.at(-1)!] : refs.slice(0, 2).reverse();

  const show = (next: number) => strip.current?.scrollTo({ left: next * strip.current.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const arrow = "press glass-dark absolute top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-30 pointer-fine:grid";
  return (
    <>
      <button
        type="button" aria-haspopup="dialog" aria-label={`${name} ${refs.length}장 보기${isPrivate ? ", 나만 보기" : ""}`}
        onClick={() => { setOpen(true); setIndex(0); dialog.current?.showModal(); strip.current?.scrollTo({ left: 0 }); }}
        className="press flex min-h-11 shrink-0 flex-col items-center gap-0.75 text-xs text-[#4f4f54]"
      >
        {/* 앞의 두 장을 겹쳐 놓은 모양 */}
        <span aria-hidden className="relative h-9.5 w-15.5">
          {covers.map((ref) => (
            // eslint-disable-next-line @next/next/no-img-element -- 권한을 확인하는 주소
            <img key={ref.id} src={ref.src} alt="" draggable={false} className={`absolute h-8.5 w-11.5 rounded-[7px] border-[1.5px] border-white object-cover shadow-sm ${ref === covers.at(-1) ? "top-0.5 left-0.5 -rotate-3" : "top-0 left-3.5 rotate-6"}`} />
          ))}
        </span>
        <span className="flex items-center gap-1">{name} {refs.length}{isPrivate && <LockIcon className="size-3" />}</span>
      </button>
      <dialog
        ref={dialog} aria-label={name} onClose={() => setOpen(false)} className="refs-dialog m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-white"
        onKeyDown={(e) => { if (e.key === "ArrowRight") show(index + 1); if (e.key === "ArrowLeft") show(index - 1); }}
      >
        <ul
          ref={strip} data-testid="photos" className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain"
          onScroll={(e) => setIndex(Math.min(refs.length - 1, Math.max(0, Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))))}
        >
          {refs.map((ref, i) => (
            <li key={ref.id} className="flex size-full shrink-0 snap-center snap-always items-center justify-center py-16">
              {/* eslint-disable-next-line @next/next/no-img-element -- 권한을 확인하는 주소 */}
              {open && <img src={ref.src} alt={ref.caption ?? `${name} ${i + 1}`} width={ref.width} height={ref.height} draggable={false} className="max-h-full w-auto max-w-full object-contain" />}
            </li>
          ))}
        </ul>
        <div className="pointer-events-none absolute inset-x-4 top-[calc(1rem+env(safe-area-inset-top))] flex h-11 items-center justify-center">
          <p className="flex items-center gap-1.5 font-semibold" role="status">{refs[index]?.caption ?? name} {index + 1} / {refs.length}{isPrivate && <LockIcon />}</p>
          <button autoFocus aria-label={`${name} 닫기`} onClick={() => dialog.current?.close()} className="press glass-dark pointer-events-auto absolute right-0 grid size-11 place-items-center rounded-full"><CloseIcon /></button>
        </div>
        {refs.length > 1 && (
          <>
            <button aria-label="이전 사진" className={`${arrow} left-4`} disabled={index === 0} onClick={() => show(index - 1)}><BackIcon /></button>
            <button aria-label="다음 사진" className={`${arrow} right-4`} disabled={index === refs.length - 1} onClick={() => show(index + 1)}><span className="rotate-180"><BackIcon /></span></button>
            <div aria-hidden className="absolute inset-x-0 bottom-[calc(2.5rem+env(safe-area-inset-bottom))] flex justify-center gap-2">
              {refs.map((r, i) => <span key={r.id} className={`size-2 rounded-full bg-white transition-opacity ${i === index ? "" : "opacity-40"}`} />)}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
