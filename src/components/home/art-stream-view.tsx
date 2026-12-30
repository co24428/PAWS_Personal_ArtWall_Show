"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { CATEGORY_GROUPS, NO_CATEGORIES, type Categories } from "@/lib/catalog";
import { today } from "@/lib/dates";
import { topicOfMonth, TOPICS } from "@/lib/topics";
import { STILL } from "@/lib/transitions";
import { ArtStream } from "@/lib/client/art-stream";
import type { Reactions, StreamItem } from "@/lib/types";
import { ArtImage } from "../art-image";
import { FilterSheet } from "../filter-sheet";
import { CloseIcon, DiceIcon, FilterIcon } from "../icons";
import { Range } from "../range";
import { TopicSheet } from "./topic-sheet";
import { ArtViewer } from "./art-viewer";

const THUMB_SIDE = 640;
const SPEED_KEY = "paws:speed";
const DEFAULT_SPEED = 45;
/** 막대 위치(0~100)를 초당 픽셀로 */
const pixelsPerSecond = (dial: number) => 8 + dial * 1.3;
const EMPTY = { columns: [], status: "loading" as const };

/** topic이 있으면 그 주제로 그린 그림만 흐른다. 주소에 남겨 두어 그림의 주제를 눌러도 이어진다. */
export function ArtStreamView({ topic }: { topic: number | null }) {
  const router = useRouter();
  const month = today().slice(0, 7);
  const [stream] = useState(() => new ArtStream());
  const { columns, status } = useSyncExternalStore(stream.subscribe, stream.getSnapshot, () => EMPTY);
  const [paused, setPaused] = useState(false);
  const [dial, setDial] = useState(DEFAULT_SPEED);
  const [filter, setFilter] = useState<Categories>(NO_CATEGORIES);
  const [filtering, setFiltering] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [opened, setOpened] = useState<{ item: StreamItem; origin: HTMLElement } | null>(null);
  const [changed, setChanged] = useState<ReadonlyMap<string, Reactions>>(new Map());
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const count = filter.subjects.length + filter.media.length;

  const params = new URLSearchParams(CATEGORY_GROUPS.flatMap(({ key, param }) => filter[key].map((v) => [param, v])));
  if (topic !== null) params.set("topic", String(topic));
  const query = params.toString();
  const setTopic = (next: number | null) => router.replace(next === null ? "/home" : `/home?topic=${next}`, { transitionTypes: STILL });
  // 크게 본 그림에서 주제를 누르면 그림을 닫고 그 주제를 보여 준다
  const [shownTopic, setShownTopic] = useState(topic);
  if (shownTopic !== topic) {
    setShownTopic(topic);
    setOpened(null);
  }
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
        const saved = localStorage.getItem(SPEED_KEY);
        if (saved !== null && Number(saved) >= 0 && Number(saved) <= 100) setDial(Number(saved));
      } catch {} // 저장소를 막아 둔 브라우저에서는 기본 속도로 시작한다
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const changeSpeed = (value: number) => {
    setDial(value);
    try {
      localStorage.setItem(SPEED_KEY, String(value));
    } catch {}
  };

  // 멈춰 두었을 때도 손으로 넘긴 뒤의 미끄러짐은 이어진다
  const moving = !opened && !filtering && !choosing && !focused && !dragging;
  const speed = paused ? 0 : pixelsPerSecond(dial);
  useEffect(() => {
    if (!moving) return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      stream.tick((now - last) / 1000, speed);
      last = now;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stream, moving, speed]);

  // 손으로 끌어 넘기기. 조금이라도 끌었으면 그림을 연 것으로 보지 않는다.
  // 손가락이 그림 밖으로 나가도 이어지도록 window에서 따라간다.
  const swallowClick = useRef(false);
  const stopDrag = useRef<AbortController | null>(null);
  useEffect(() => () => stopDrag.current?.abort(), []);
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    swallowClick.current = false;
    let x = e.clientX;
    let time = e.timeStamp;
    let velocity = 0;
    let moved = false;
    stream.fling(0);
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
      if (m.timeStamp > time) velocity = ((m.clientX - x) / (m.timeStamp - time)) * 1000;
      x = m.clientX;
      time = m.timeStamp;
    };
    const up = (u: globalThis.PointerEvent) => {
      abort.abort();
      setDragging(false);
      // 놓기 직전까지 움직였을 때만 미끄러진다
      if (moved && u.timeStamp - time < 80 && !matchMedia("(prefers-reduced-motion: reduce)").matches) stream.fling(velocity);
    };
    window.addEventListener("pointermove", move, { signal: abort.signal });
    window.addEventListener("pointerup", up, { signal: abort.signal });
    window.addEventListener("pointercancel", up, { signal: abort.signal });
  };

  return (
    <div className="fixed inset-0 overflow-clip md:left-0">
      <div
        ref={stage} data-testid="stage" role="region" aria-label="흐르는 그림"
        className="absolute inset-x-0 top-[calc(4.5rem+env(safe-area-inset-top))] bottom-[calc(10rem+env(safe-area-inset-bottom))] touch-pan-y select-none md:top-15 md:bottom-25"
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
                className="press-soft block size-full rounded-xs shadow-[0_1px_2px_rgb(0_0_0/0.1),0_10px_24px_rgb(40_34_24/0.13)]"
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
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-10 text-center text-muted md:pl-65" role="status">
            {status === "loading" && "그림을 거는 중…"}
            {status === "error" && <>그림을 불러오지 못했어요.<button className="btn-quiet" onClick={() => stream.retry()}>다시 시도</button></>}
            {status === "empty" && (topic !== null
              ? <>이 주제로 그린 그림이 아직 없어요. 첫 그림을 걸어 보세요.<Link href={`/upload?topic=${topic}`} transitionTypes={["up"]} className="btn-primary">이 주제로 올리기</Link><button className="btn-quiet" onClick={() => setTopic(null)}>모두 보기</button></>
              : count
              ? <>고른 조건에 맞는 그림이 아직 없어요.<button className="btn-quiet" onClick={() => setFilter(NO_CATEGORIES)}>모두 보기</button></>
              : <>아직 공개된 그림이 없어요.<Link href="/upload" transitionTypes={["up"]} className="btn-primary">첫 그림 올리기</Link></>)}
          </div>
        )}
      </div>

      <h1 className="large-title absolute top-[calc(1rem+env(safe-area-inset-top))] left-5 md:sr-only">홈</h1>
      <div className={`press-soft glass absolute top-[calc(1rem+env(safe-area-inset-top))] right-17.5 flex h-11 max-w-[calc(100%-9.5rem)] items-center rounded-full md:right-auto md:left-65 md:max-w-sm ${topic !== null ? "bg-accent! text-white" : ""}`}>
        <button onClick={() => setChoosing(true)} aria-haspopup="dialog" className={`flex h-11 min-w-0 items-center gap-2 pl-3 text-left ${topic !== null ? "pr-1" : "pr-4"}`}>
          <DiceIcon className={`size-6 shrink-0 ${topic !== null ? "" : "text-accent"}`} />
          <span className="min-w-0 leading-4">
            <span className={`block text-[0.6875rem] font-medium ${topic !== null ? "opacity-80" : "text-muted"}`}>{topic === null || topic === topicOfMonth(month) ? "이달의 주제" : "모아 보는 주제"}</span>
            <span className="block truncate text-sm font-semibold">{TOPICS[topic ?? topicOfMonth(month)]}</span>
          </span>
        </button>
        {topic !== null && <button aria-label="주제 지우기" onClick={() => setTopic(null)} className="grid size-11 shrink-0 place-items-center"><CloseIcon className="size-3.5" /></button>}
      </div>
      <button
        onClick={() => setFiltering(true)} aria-haspopup="dialog" aria-label={count ? `필터 ${count}개` : "필터"}
        className={`btn-round absolute top-[calc(1rem+env(safe-area-inset-top))] right-4 ${count ? "bg-accent! text-white" : ""}`}
      ><FilterIcon /></button>
      <div className="glass absolute inset-x-5.25 bottom-[calc(5.6875rem+env(safe-area-inset-bottom)*0.4)] mx-auto flex h-12.5 max-w-md items-center gap-2.5 rounded-full pr-4 pl-1 text-sm text-[#5c5c61] md:bottom-7 md:left-65 md:max-w-100">
        <button className="press grid size-11 shrink-0 place-items-center text-ink" aria-label={paused ? "재생" : "일시정지"} onClick={() => setPaused((p) => !p)}>
          <svg viewBox="0 0 20 20" className="size-5" fill="currentColor" aria-hidden>
            {paused
              ? <path d="M5 3.8c0-1 1-1.6 1.9-1.1l10 6.2c.8.5.8 1.7 0 2.2l-10 6.2c-.8.5-1.9-.1-1.9-1.1z" />
              : <><rect x="4" y="3" width="4.2" height="14" rx="1.4" /><rect x="11.8" y="3" width="4.2" height="14" rx="1.4" /></>}
          </svg>
        </button>
        <span aria-hidden className="shrink-0 whitespace-nowrap">느리게</span>
        <Range aria-label="흐르는 속도" min={0} max={100} value={dial} onValue={changeSpeed} className="touch-none!" />
        <span aria-hidden className="shrink-0 whitespace-nowrap">빠르게</span>
      </div>
      <TopicSheet open={choosing} month={month} topic={topic} onPick={setTopic} onClose={() => setChoosing(false)} />
      <FilterSheet open={filtering} groups={["subjects", "media"]} value={filter} onChange={setFilter} onClose={() => setFiltering(false)} />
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
