"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { CATEGORY_GROUPS, NO_CATEGORIES, type Categories } from "@/lib/catalog";
import { ArtStream } from "@/lib/client/art-stream";
import type { Reactions, StreamItem } from "@/lib/types";
import { ArtImage } from "../art-image";
import { ArtViewer } from "./art-viewer";
import { FilterSheet } from "./filter-sheet";

const THUMB_SIDE = 640;
const SPEED_KEY = "paws:stream-speed";
/** 막대 위치(-100~100)를 초당 픽셀로. 가운데가 기본이고 양 끝은 4배 느리거나 빠르다. 일정하게 느껴지도록 배수로 바뀐다. */
const pixelsPerSecond = (dial: number) => 38 * 4 ** (dial / 100);
const EMPTY = { columns: [], status: "loading" as const };

export function ArtStreamView() {
  const [stream] = useState(() => new ArtStream());
  const { columns, status } = useSyncExternalStore(stream.subscribe, stream.getSnapshot, () => EMPTY);
  const [paused, setPaused] = useState(false);
  const [dial, setDial] = useState(0);
  const [filter, setFilter] = useState<Categories>(NO_CATEGORIES);
  const [filtering, setFiltering] = useState(false);
  const [opened, setOpened] = useState<{ item: StreamItem; origin: HTMLElement } | null>(null);
  const [changed, setChanged] = useState<ReadonlyMap<string, Reactions>>(new Map());
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const count = filter.subjects.length + filter.media.length;

  const query = new URLSearchParams(CATEGORY_GROUPS.flatMap(({ key, param }) => filter[key].map((v) => [param, v]))).toString();
  useEffect(() => stream.open(query), [stream, query]);

  useLayoutEffect(() => {
    stream.attach(track.current!);
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) stream.resize({ width, height });
    });
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, [stream]);

  // 지난번 속도를 되살리고, 동작 줄이기를 켠 사람에게는 멈춘 채로 시작한다
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
      try {
        const saved = Number(localStorage.getItem(SPEED_KEY));
        if (Math.abs(saved) <= 100) setDial(saved);
      } catch {} // 저장소를 막아 둔 브라우저에서는 기본 속도로 시작한다
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const changeSpeed = (next: number) => {
    // 가운데 근처에서는 기본 속도에 딱 맞춘다
    const value = Math.abs(next) < 6 ? 0 : next;
    setDial(value);
    try {
      localStorage.setItem(SPEED_KEY, String(value));
    } catch {}
  };

  const playing = !paused && !opened && !filtering && !focused && !dragging;
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      stream.tick((now - last) / 1000, pixelsPerSecond(dial));
      last = now;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stream, playing, dial]);

  // 손으로 끌어 넘기기. 조금이라도 끌었으면 그림을 연 것으로 보지 않는다.
  // 손가락이 그림 밖으로 나가도 이어지도록 window에서 따라간다.
  const swallowClick = useRef(false);
  const stopDrag = useRef<AbortController | null>(null);
  useEffect(() => () => stopDrag.current?.abort(), []);
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    swallowClick.current = false;
    let x = e.clientX;
    let moved = false;
    stopDrag.current?.abort();
    const abort = new AbortController();
    stopDrag.current = abort;
    const move = (m: globalThis.PointerEvent) => {
      if (!m.isPrimary) return;
      if (!moved) {
        if (Math.abs(m.clientX - x) < 7) return;
        moved = true;
        swallowClick.current = true;
        setDragging(true);
      }
      stream.drag(m.clientX - x);
      x = m.clientX;
    };
    const up = () => {
      abort.abort();
      setDragging(false);
    };
    window.addEventListener("pointermove", move, { signal: abort.signal });
    window.addEventListener("pointerup", up, { signal: abort.signal });
    window.addEventListener("pointercancel", up, { signal: abort.signal });
  };

  return (
    <div className="fixed inset-x-0 top-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] flex flex-col overflow-clip pt-[env(safe-area-inset-top)] md:bottom-0 md:left-52">
      <h1 className="sr-only">홈</h1>
      <div className="relative min-h-0 flex-1 py-5 md:py-8">
        <div
          ref={stage} data-testid="stage" role="region" aria-label="흐르는 그림" className="relative size-full touch-pan-y select-none"
          onPointerDown={down}
          onFocus={(e) => {
            const visible = e.target.matches(":focus-visible");
            setFocused(visible);
            if (!visible) return;
            // 키보드로 고른 그림이 화면 밖이면 띠를 움직여 보여 준다
            const [a, s] = [e.target.getBoundingClientRect(), stage.current!.getBoundingClientRect()];
            if (a.right > s.right) stream.drag(s.right - a.right - 16);
            else if (a.left < s.left) stream.drag(s.left - a.left + 16);
          }}
          onBlur={() => setFocused(false)}
        >
          <ul ref={track} data-testid="track" className="absolute inset-y-0 left-0 will-change-transform">
            {columns.flatMap((column) => column.placed.map(({ key, item, left, top, width, height }) => (
              <li key={key} className="absolute" style={{ left: column.x + left, top, width, height }}>
                <button
                  aria-label={`${item.title || "제목 없는 그림"}, ${item.owner.nickname}`}
                  className="press-soft block size-full shadow-[0_3px_14px_rgb(0_0_0/0.2)]"
                  style={opened?.item === item ? { visibility: "hidden" } : undefined}
                  onClick={(e) => {
                    if (swallowClick.current) swallowClick.current = false;
                    else setOpened({ item, origin: e.currentTarget });
                  }}
                >
                  <ArtImage artwork={item} kind={Math.max(width, height) * devicePixelRatio > THUMB_SIDE ? "image" : "thumb"} eager />
                </button>
              </li>
            )))}
          </ul>
          {!columns.length && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center text-muted" role="status">
              {status === "loading" && "그림을 거는 중…"}
              {status === "error" && <>그림을 불러오지 못했어요.<button className="btn-quiet text-ink" onClick={() => stream.retry()}>다시 시도</button></>}
              {status === "empty" && (count
                ? <>조건에 맞는 그림이 없어요.<button className="btn-quiet text-ink" onClick={() => setFilter(NO_CATEGORIES)}>모두 보기</button></>
                : <>아직 공개된 그림이 없어요.<Link href="/upload" className="btn-primary">첫 그림 올리기</Link></>)}
            </div>
          )}
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-sm shrink-0 items-center gap-3 px-6 text-sm text-muted">
        <span aria-hidden>느리게</span>
        <div className="relative flex-1">
          <span aria-hidden className="absolute top-1/2 left-1/2 h-3 w-0.5 -translate-1/2 rounded-full bg-line" />
          <input
            type="range" aria-label="흐르는 속도" min={-100} max={100} step={1} value={dial} className="relative block touch-none!"
            aria-valuetext={`기본의 ${(pixelsPerSecond(dial) / pixelsPerSecond(0)).toFixed(1)}배`} onChange={(e) => changeSpeed(Number(e.target.value))}
          />
        </div>
        <span aria-hidden>빠르게</span>
      </div>
      <div className="flex shrink-0 items-center justify-center gap-3 pt-1 pb-5 md:pb-8">
        <button className={count ? "btn-primary" : "btn-quiet"} onClick={() => setFiltering(true)} aria-haspopup="dialog">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 7h16M7 12h10M10 17h4" /></svg>
          필터{count > 0 && <span className="tabular-nums">{count}</span>}
        </button>
        <button className="btn-quiet w-32" onClick={() => setPaused((p) => !p)}>
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>{paused ? <path d="M8 5.5v13l11-6.5z" /> : <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />}</svg>
          {paused ? "재생" : "일시정지"}
        </button>
      </div>
      <FilterSheet open={filtering} value={filter} onChange={setFilter} onClose={() => setFiltering(false)} />
      {opened && (
        <ArtViewer
          key={opened.item.id} item={opened.item} origin={opened.origin} reactions={changed.get(opened.item.id) ?? opened.item.reactions}
          onReactions={(r) => setChanged((prev) => new Map(prev).set(opened.item.id, r))}
          onClosed={() => { setOpened(null); requestAnimationFrame(() => opened.origin.focus({ preventScroll: true })); }}
        />
      )}
    </div>
  );
}
