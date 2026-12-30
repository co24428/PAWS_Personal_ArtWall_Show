"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { dayName, monthDays, shiftMonth } from "@/lib/dates";
import { STILL } from "@/lib/transitions";
import type { DayArtwork } from "@/lib/types";
import { ArtImage } from "../art-image";
import { BackIcon } from "../icons";
import { Segmented } from "../segmented";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

/** 그린 날에 그날의 그림이 채워지는 달력. 한 해를 한눈에 보면 작은 칸으로 바뀐다. */
export function ArtCalendar({ initial, today, artworks }: { initial: string; today: string; /** 한 해치 */ artworks: DayArtwork[] }) {
  const router = useRouter();
  const path = usePathname();
  const [month, setMonth] = useState(initial);
  const [view, setView] = useState<"month" | "year">("month");
  const [day, setDay] = useState<string | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const year = month.slice(0, 4);

  const byDay = new Map<string, DayArtwork[]>();
  for (const a of artworks) byDay.set(a.drawnOn, [...(byDay.get(a.drawnOn) ?? []), a]);
  const inMonth = artworks.filter((a) => a.drawnOn.startsWith(month)).length;

  // 해가 바뀌면 그 해의 그림을 새로 받는다
  const go = (next: string) => {
    if (next.slice(0, 4) === year) {
      setMonth(next);
      window.history.replaceState(null, "", `${path}?m=${next}`);
    } else router.replace(`${path}?m=${next}`, { scroll: false, transitionTypes: STILL });
  };
  const step = (by: number) => {
    const next = shiftMonth(month, view === "year" ? by * 12 : by);
    go(next > today.slice(0, 7) ? today.slice(0, 7) : next);
  };
  const atEnd = view === "year" ? year === today.slice(0, 4) : month === today.slice(0, 7);
  const open = (date: string) => {
    setDay(date);
    sheet.current?.showModal();
  };

  return (
    <>
      <div className="mx-auto mb-5 max-w-56"><Segmented label="보기" value={view} onChange={setView} options={[["month", "월"], ["year", "년"]]} /></div>
      <div className="mb-4 flex items-center justify-between">
        <button className="btn-round" aria-label={view === "year" ? "지난해" : "지난달"} onClick={() => step(-1)}><BackIcon /></button>
        <div className="text-center" aria-live="polite">
          <h2 className="text-[1.625rem] leading-8 font-bold">{view === "year" ? `${year}년` : `${year}년 ${Number(month.slice(5))}월`}</h2>
          <p className="text-[0.9375rem] text-muted">그림 {view === "year" ? artworks.length : inMonth}장</p>
        </div>
        <button className="btn-round" aria-label={view === "year" ? "다음 해" : "다음 달"} disabled={atEnd} onClick={() => step(1)}><span className="rotate-180"><BackIcon /></span></button>
      </div>

      {view === "month" ? (
        <div key={month} className="-mx-2 animate-[vt-fade_260ms_ease-out] sm:mx-0">
          <div aria-hidden className="mb-1.5 grid grid-cols-7 text-center text-xs text-muted">{WEEK.map((w) => <span key={w}>{w}</span>)}</div>
          <ul className="grid grid-cols-7 gap-1 sm:gap-2" aria-label="날짜">
            {monthDays(month).map((date, i) => {
              if (!date) return <li key={`blank-${i}`} role="presentation" />;
              const list = byDay.get(date);
              const number = Number(date.slice(8));
              const ring = date === today ? "outline-2 outline-offset-1 outline-accent" : "";
              return (
                <li key={date}>
                  {list ? (
                    <button onClick={() => open(date)} aria-label={`${dayName(date)}, 그림 ${list.length}장`} className={`press art-shadow relative block w-full rounded-[5px] ${ring}`}>
                      <ArtImage artwork={list[0]} kind="thumb" crop eager className="rounded-[5px]" />
                      <span className="absolute top-0.5 left-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-white/85 px-1 text-[0.6875rem] font-semibold tabular-nums">{number}</span>
                      {list.length > 1 && <span className="absolute right-0.5 bottom-0.5 rounded-full bg-accent px-1.5 text-[0.6875rem] leading-4.5 font-semibold text-white">+{list.length - 1}</span>}
                    </button>
                  ) : (
                    <span className={`block aspect-5/7 rounded-[5px] p-1.5 text-xs tabular-nums ${date > today ? "text-[#b4b4b8]" : "bg-[rgb(118_118_128/0.09)] text-muted"} ${ring}`}>{number}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <ul className="grid animate-[vt-fade_260ms_ease-out] grid-cols-3 gap-x-4 gap-y-5 sm:grid-cols-4">
          {Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`).map((m) => {
            const count = artworks.filter((a) => a.drawnOn.startsWith(m)).length;
            return (
              <li key={m}>
                <button disabled={m > today.slice(0, 7)} onClick={() => { go(m); setView("month"); }} aria-label={`${Number(m.slice(5))}월, 그림 ${count}장`} className="press block w-full text-left disabled:opacity-40">
                  <span className="mb-1.5 block text-[0.9375rem] font-semibold">{Number(m.slice(5))}월</span>
                  <span className="grid grid-cols-7 gap-0.75">
                    {monthDays(m).map((date, d) => {
                      const n = date ? (byDay.get(date)?.length ?? 0) : 0;
                      return <span key={d} className={`aspect-square rounded-[3px] ${!date ? "" : n ? "bg-accent" : "bg-fill"}`} style={n ? { opacity: n > 2 ? 1 : n === 2 ? 0.75 : 0.5 } : undefined} />;
                    })}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <dialog ref={sheet} className="sheet" aria-labelledby="day-title" onClick={(e) => e.target === sheet.current && sheet.current?.close()}>
        <h2 id="day-title" className="mb-4 text-[1.375rem] leading-7 font-bold">{day && dayName(day)}</h2>
        {day && (
          <ul className={`grid items-end gap-4 ${byDay.get(day)?.length === 1 ? "mx-auto max-w-64" : "grid-cols-2"}`}>
            {byDay.get(day)?.map((a) => (
              <li key={a.id}>
                <Link href={`/a/${a.id}`} transitionTypes={["push"]} className="press-soft block">
                  <ArtImage artwork={a} kind="thumb" eager className="art-shadow" />
                  <span className="mt-2 block truncate text-center text-[0.9375rem] font-medium">{a.title || "제목 없는 그림"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </dialog>
    </>
  );
}
