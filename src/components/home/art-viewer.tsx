"use client";

import { useLayoutEffect, useRef, type PointerEvent } from "react";
import { imageSrc } from "@/lib/image-src";
import type { Reactions, StreamItem } from "@/lib/types";
import { ArtImage } from "../art-image";
import { ArtInfo } from "../art-info";
import { CloseIcon } from "../icons";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
const DISMISS = 90; // 이만큼 아래로 끌면 닫는다

/** 누른 그림이 제자리에서 커지고, 닫거나 아래로 끌면 원래 자리로 돌아간다. */
export function ArtViewer({ item, reactions, origin, onReactions, onClosed }: {
  item: StreamItem; reactions: Reactions; origin: HTMLElement; onReactions: (r: Reactions) => void; onClosed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const drag = useRef<{ x: number; y: number; dy: number } | null>(null);
  const ratio = item.imgWidth / item.imgHeight;
  const faders = () => [...dialog.current!.querySelectorAll<HTMLElement>("[data-fade]")];

  /** 화면 속 원래 그림 자리에서 지금 자리까지의 변형 */
  const fromOrigin = () => {
    const el = art.current!;
    const current = el.style.transform;
    el.style.transform = "none";
    const a = origin.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    el.style.transform = current;
    return `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})`;
  };

  useLayoutEffect(() => {
    const d = dialog.current!;
    if (!d.open) d.showModal();
    if (calm()) return;
    art.current!.animate([{ transform: fromOrigin() }, { transform: "none" }], { duration: 520, easing: EASE });
    faders().forEach((e) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-out" }));
    // 처음 열릴 때 한 번만 움직인다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = async () => {
    if (closing.current) return;
    closing.current = true;
    if (!calm()) {
      faders().forEach((e) => e.animate([{ opacity: e.style.opacity || 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }));
      await art.current!.animate([{ transform: art.current!.style.transform || "none" }, { transform: fromOrigin() }], { duration: 420, easing: EASE, fill: "forwards" }).finished.catch(() => {});
    }
    onClosed();
  };

  const down = (e: PointerEvent) => {
    if (closing.current || !e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, dy: 0 };
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || !e.isPrimary) return;
    d.dy = Math.max(0, e.clientY - d.y);
    art.current!.style.transform = `translate(${(e.clientX - d.x) * 0.6}px, ${d.dy}px) scale(${1 - Math.min(0.3, d.dy / 900)})`;
    faders().forEach((el) => { el.style.opacity = String(1 - Math.min(1, d.dy / 260)); });
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.dy > DISMISS) return void close();
    const el = art.current!;
    const from = el.style.transform;
    el.style.transform = "";
    if (from && !calm()) el.animate([{ transform: from }, { transform: "none" }], { duration: 320, easing: EASE });
    faders().forEach((f) => { f.style.opacity = ""; });
  };

  return (
    <dialog
      ref={dialog} aria-label={item.title || "제목 없는 그림"}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return; // 위에 뜬 레퍼런스 창을 닫은 것
        e.preventDefault();
        close();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-x-clip overflow-y-auto overscroll-contain bg-transparent text-ink backdrop:bg-transparent"
    >
      <div data-fade aria-hidden className="fixed inset-0 bg-wall" onClick={close} />
      <div className="relative mx-auto flex min-h-full max-w-xl flex-col px-5 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1.75rem+env(safe-area-inset-bottom))]">
        <div data-fade className="flex justify-end"><button autoFocus aria-label="닫기" onClick={close} className="btn-round"><CloseIcon /></button></div>
        <div className="flex flex-1 items-center justify-center py-5" onClick={(e) => e.target === e.currentTarget && close()}>
          <div
            ref={art} data-testid="viewer-art" className="art-shadow-lg relative z-10 w-full cursor-grab touch-none rounded-[3px] active:cursor-grabbing"
            style={{ maxWidth: `min(100%, calc(max(14rem, 100dvh - 23rem) * ${ratio}))`, backgroundImage: `url(${imageSrc(item, "thumb")})`, backgroundSize: "100% 100%" }}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          >
            {/* 고화질을 받는 동안 뒤에 깔린 썸네일이 보인다 */}
            <ArtImage artwork={item} kind="image" clear className="rounded-[3px]" />
          </div>
        </div>
        <div data-fade><ArtInfo item={item} reactions={reactions} onReactions={onReactions} /></div>
      </div>
    </dialog>
  );
}
