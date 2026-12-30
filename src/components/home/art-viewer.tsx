"use client";

import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { imageSrc } from "@/lib/image-src";
import type { Reactions, StreamItem } from "@/lib/types";
import { ArtImage } from "../art-image";
import { Avatar } from "../avatar";
import { RefButton } from "../ref-button";
import { ReactionBar } from "../reaction-bar";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

/** 누른 그림이 제자리에서 커지며 위에 뜨고, 아래에 작가와 날짜가 나온다. 닫으면 원래 자리로 돌아간다. */
export function ArtViewer({ item, reactions, origin, onReactions, onClosed }: {
  item: StreamItem; reactions: Reactions; origin: HTMLElement; onReactions: (r: Reactions) => void; onClosed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const ratio = item.imgWidth / item.imgHeight;

  /** 화면 속 원래 그림 자리에서 지금 자리까지의 변형 */
  const fromOrigin = () => {
    const a = origin.getBoundingClientRect();
    const b = art.current!.getBoundingClientRect();
    return `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${a.width / b.width})`;
  };

  useLayoutEffect(() => {
    const d = dialog.current!;
    if (!d.open) d.showModal();
    if (calm()) return;
    art.current!.animate([{ transform: fromOrigin() }, { transform: "none" }], { duration: 460, easing: EASE });
    d.querySelectorAll("[data-fade]").forEach((e) => e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: 80, fill: "backwards" }));
    // 처음 열릴 때 한 번만 움직인다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = async () => {
    if (closing.current) return;
    closing.current = true;
    if (!calm()) {
      dialog.current!.querySelectorAll("[data-fade]").forEach((e) => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }));
      await art.current!.animate([{ transform: "none" }, { transform: fromOrigin() }], { duration: 360, easing: EASE, fill: "forwards" }).finished.catch(() => {});
    }
    onClosed();
  };

  return (
    <dialog
      ref={dialog} aria-label={item.title || "제목 없는 그림"}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return; // 위에 뜬 레퍼런스 창을 닫은 것
        e.preventDefault();
        close();
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto overscroll-contain bg-transparent text-ink backdrop:bg-transparent"
    >
      <div data-fade aria-hidden className="fixed inset-0 bg-wall" onClick={close} />
      <div className="relative flex min-h-full flex-col px-5 pt-[calc(4rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))]" onClick={(e) => e.target === e.currentTarget && close()}>
        <button
          data-fade autoFocus aria-label="닫기" onClick={close}
          className="press absolute top-[calc(0.6rem+env(safe-area-inset-top))] right-3 flex size-11 items-center justify-center rounded-full bg-fill"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <div className="flex flex-1 items-center justify-center" onClick={(e) => e.target === e.currentTarget && close()}>
          <div ref={art} data-testid="viewer-art" className="relative z-10 shadow-xl" style={{ width: `min(100%, calc((100dvh - 20rem) * ${ratio}))`, backgroundImage: `url(${imageSrc(item, "thumb")})`, backgroundSize: "100% 100%" }}>
            {/* 고화질을 받는 동안 뒤에 깔린 썸네일이 보인다 */}
            <ArtImage artwork={item} kind="image" clear />
          </div>
        </div>
        <div data-fade className="mx-auto mt-4 w-full max-w-lg">
          <div className="flex min-h-11 items-center justify-between gap-3">
            <h2 className="min-w-0 text-xl font-bold">{item.title || "제목 없는 그림"}</h2>
            <RefButton artworkId={item.id} refs={item.refs} isPrivate={item.refsPrivate} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <Link href={item.isMine ? "/me" : `/u/${item.owner.publicId}`} transitionTypes={["push"]} className="press flex min-h-11 min-w-0 items-center gap-2.5">
              <Avatar person={item.owner} className="size-10" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{item.owner.nickname}</span>
                <span className="block truncate text-sm text-muted">@{item.owner.publicId}</span>
              </span>
            </Link>
            <p className="shrink-0 text-sm text-muted">{new Intl.DateTimeFormat("ko-KR", { dateStyle: "long" }).format(new Date(item.createdAt))}</p>
          </div>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-2">
            <ReactionBar artworkId={item.id} initial={reactions} isMine={item.isMine} onChange={onReactions} />
            <Link href={`/a/${item.id}`} className="press inline-flex min-h-11 items-center px-2 text-sm font-medium text-accent">자세히 보기</Link>
          </div>
        </div>
      </div>
    </dialog>
  );
}
