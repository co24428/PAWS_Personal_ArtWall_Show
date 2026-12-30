"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Source } from "@/lib/client/image";
import { moveAll, moveCorner, type Corners } from "@/lib/crop";

const NAMES = ["왼쪽 위", "오른쪽 위", "오른쪽 아래", "왼쪽 아래"];
const LOUPE = 116;
const ZOOM = 2.5;

type Drag = { index: number | "all"; from: { x: number; y: number }; start: Corners };

export function CropEditor({ source, corners, onChange }: {
  source: Source; corners: Corners; onChange: (corners: Corners, cornerMoved: boolean) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [loupe, setLoupe] = useState<{ index: number; width: number; height: number } | null>(null);
  const { width, height } = source.canvas;
  const points = corners.map((p) => `${p.x * 100},${p.y * 100}`).join(" ");

  const down = (index: Drag["index"], e: PointerEvent) => {
    if (drag.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    (e.currentTarget as HTMLElement).focus?.({ preventScroll: true });
    drag.current = { index, from: { x: e.clientX, y: e.clientY }, start: corners };
    if (index !== "all") {
      const r = box.current!.getBoundingClientRect();
      setLoupe({ index, width: r.width, height: r.height });
    }
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const r = box.current!.getBoundingClientRect();
    const dx = (e.clientX - d.from.x) / r.width;
    const dy = (e.clientY - d.from.y) / r.height;
    if (d.index === "all") onChange(moveAll(d.start, dx, dy), false);
    else {
      const next = moveCorner(corners, d.index, { x: d.start[d.index].x + dx, y: d.start[d.index].y + dy });
      if (next !== corners) onChange(next, true);
    }
  };
  const up = () => {
    drag.current = null;
    setLoupe(null);
  };
  const key = (index: number) => (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    onChange(moveCorner(corners, index, { x: corners[index].x + d[0] / 500, y: corners[index].y + d[1] / 500 }), true);
  };
  const handlers = { onPointerMove: move, onPointerUp: up, onPointerCancel: up };
  const focus = loupe && corners[loupe.index];

  return (
    <div className="flex justify-center px-2 py-6 select-none">
      <div ref={box} className="relative" style={{ aspectRatio: width / height, width: `min(100%, calc(52dvh * ${width / height}))` }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저 안의 임시 파일 */}
        <img src={source.url} alt="자를 사진" draggable={false} className="size-full rounded-md" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <path d={`M0 0H100V100H0ZM${points.replaceAll(" ", "L")}Z`} fillRule="evenodd" className="fill-black/52" />
          <polygon
            points={points} className="cursor-move touch-none fill-transparent stroke-white" strokeWidth="2" vectorEffect="non-scaling-stroke"
            onPointerDown={(e) => down("all", e)} {...handlers}
          />
        </svg>
        {corners.map((p, i) => (
          <button
            key={i} type="button" aria-label={`${NAMES[i]} 꼭짓점. 방향키로 옮길 수 있어요`}
            className="absolute flex size-12 -translate-1/2 touch-none items-center justify-center rounded-full"
            style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
            onPointerDown={(e) => down(i, e)} onKeyDown={key(i)} {...handlers}
          >
            <span className={`size-5 rounded-full bg-white shadow-[0_0_0_0.5px_rgb(0_0_0/0.2),0_2px_8px_rgb(0_0_0/0.5)] transition-transform duration-300 ease-spring ${loupe?.index === i ? "scale-60" : ""}`} />
          </button>
        ))}
        {loupe && focus && (
          <div
            aria-hidden data-testid="loupe"
            className="pointer-events-none absolute z-10 rounded-full border-3 border-white bg-[#111] bg-no-repeat shadow-[0_12px_30px_rgb(0_0_0/0.5)]"
            style={{
              width: LOUPE, height: LOUPE, boxSizing: "content-box", top: -12, [focus.x < 0.5 ? "right" : "left"]: -12,
              backgroundImage: `url(${source.url})`,
              backgroundSize: `${loupe.width * ZOOM}px ${loupe.height * ZOOM}px`,
              backgroundPosition: `${LOUPE / 2 - focus.x * loupe.width * ZOOM}px ${LOUPE / 2 - focus.y * loupe.height * ZOOM}px`,
            }}
          >
            <span className="absolute top-1/2 left-1/2 h-5 w-px -translate-1/2 bg-white mix-blend-difference" />
            <span className="absolute top-1/2 left-1/2 h-px w-5 -translate-1/2 bg-white mix-blend-difference" />
          </div>
        )}
      </div>
    </div>
  );
}
