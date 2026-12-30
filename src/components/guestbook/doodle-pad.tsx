"use client";

import { useRef, useState, type PointerEvent } from "react";
import { canDraw, DOODLE, DOODLE_COLORS, DOODLE_WIDTHS } from "@/lib/doodle";
import type { Doodle } from "@/lib/types";
import { Swatch } from "../border-picker";
import { UndoIcon } from "../icons";
import { DoodleView } from "./doodle-view";

const COLOR_NAMES = ["검정", "빨강", "노랑", "초록", "파랑", "보라"];
const WIDTH_NAMES = ["가는 선", "보통 선", "굵은 선"];

/** 손가락으로 그리는 작은 종이 */
export function DoodlePad({ value, onChange }: { value: Doodle; onChange: (update: (doodle: Doodle) => Doodle) => void }) {
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState(1);
  const drawing = useRef(false);

  const at = (e: PointerEvent, x: number, y: number) => {
    const r = e.currentTarget.getBoundingClientRect();
    const fit = (v: number, max: number) => Math.round(Math.min(max, Math.max(0, v * max)));
    return [fit((x - r.left) / r.width, DOODLE.width), fit((y - r.top) / r.height, DOODLE.height)];
  };
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || !canDraw(value)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const p = at(e, e.clientX, e.clientY);
    onChange((d) => [...d, { c: color, w: width, p }]);
  };
  const move = (e: PointerEvent) => {
    if (!drawing.current || !e.isPrimary) return;
    // 빠르게 그을 때 한 번에 몰아서 오는 중간 점도 쓴다
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    const points = (events.length ? events : [e]).map((m) => at(e, m.clientX, m.clientY));
    onChange((d) => {
      const last = d.at(-1);
      if (!last || !canDraw(d)) return d;
      const p = [...last.p];
      for (const [x, y] of points) if (Math.hypot(x - p.at(-2)!, y - p.at(-1)!) >= 2) p.push(x, y);
      return p.length === last.p.length ? d : [...d.slice(0, -1), { ...last, p }];
    });
  };
  const up = () => { drawing.current = false; };

  return (
    <>
      <div
        data-testid="pad" role="img" aria-label="낙서하는 종이" className="touch-none overflow-hidden rounded-2xl bg-white shadow-[0_0_0_0.5px_rgb(0_0_0/0.12)] select-none"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      ><DoodleView doodle={value} /></div>
      <div className="mt-2 flex items-center justify-between">
        <div role="group" aria-label="색" className="-ml-1.5 flex">
          {DOODLE_COLORS.map((c, i) => <button key={c} type="button" aria-label={COLOR_NAMES[i]} aria-pressed={color === i} onClick={() => setColor(i)} className="press grid h-11 w-10 place-items-center"><Swatch color={c} active={color === i} /></button>)}
        </div>
      </div>
      <div className="mb-3 flex items-center justify-between">
        <div role="group" aria-label="굵기" className="-ml-1.5 flex">
          {DOODLE_WIDTHS.map((w, i) => (
            <button key={w} type="button" aria-label={WIDTH_NAMES[i]} aria-pressed={width === i} onClick={() => setWidth(i)} className={`press grid size-11 place-items-center rounded-full ${width === i ? "bg-fill" : ""}`}>
              <span className="rounded-full bg-ink" style={{ width: w + 3, height: w + 3 }} />
            </button>
          ))}
        </div>
        {!canDraw(value) && <span role="status" className="text-sm text-muted">종이가 꽉 찼어요</span>}
        <button type="button" aria-label="한 획 되돌리기" disabled={!value.length} onClick={() => onChange((d) => d.slice(0, -1))} className="press grid size-11 place-items-center disabled:opacity-35"><UndoIcon /></button>
      </div>
    </>
  );
}
