"use client";

import { useEffect, useRef, useState } from "react";
import { Warper } from "@/lib/client/warp";
import { NO_FILTERS, type Filters } from "@/lib/crop";
import { BorderPicker } from "../border-picker";
import { RangeRow } from "../range";
import { Switch } from "../switch";
import { Segmented } from "../segmented";
import type { ImageEdit } from "./use-image-edit";

const SLIDERS: [keyof Filters, string, number][] = [
  ["brightness", "밝기", -100], ["contrast", "대비", -100], ["saturation", "채도", -100], ["sharpness", "선명도", 0], ["warmth", "색온도", -100],
];

export function AdjustStep({ edit: { source, output, filters, setFilters, border, setBorder, rotate }, onError }: {
  edit: ImageEdit; onError: (message: string) => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const warper = useRef<Warper | null>(null);
  const [comparing, setComparing] = useState(false);
  const [paperMissing, setPaperMissing] = useState(false);
  const [tab, setTab] = useState<"filters" | "border">("filters");

  useEffect(() => {
    if (!source) return;
    try {
      warper.current = new Warper(source.canvas);
      warper.current.canvas.className = "block size-full object-cover";
      holder.current!.append(warper.current.canvas);
    } catch (e) {
      onError(e instanceof Error ? e.message : "사진 편집기를 열지 못했어요.");
    }
    return () => {
      warper.current?.canvas.remove();
      warper.current?.dispose();
      warper.current = null;
    };
  }, [source, onError]);

  useEffect(() => {
    if (!output) return;
    const scale = Math.min(1, 1000 / Math.max(output.size.width, output.size.height));
    const size = { width: Math.max(1, Math.round(output.size.width * scale)), height: Math.max(1, Math.round(output.size.height * scale)) };
    const frame = requestAnimationFrame(() => {
      try {
        warper.current?.render(output.corners, size, comparing ? NO_FILTERS : filters);
        if (!comparing) setPaperMissing(warper.current?.paperMissing ?? false);
      } catch (e) {
        onError(e instanceof Error ? e.message : "보정하지 못했어요.");
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [output, filters, comparing, source, onError]);

  if (!output) return null;
  const ratio = output.size.width / output.size.height;
  const changed = Object.values(filters).some(Boolean);
  const compare = {
    onPointerDown: () => setComparing(true), onPointerUp: () => setComparing(false),
    onPointerLeave: () => setComparing(false), onPointerCancel: () => setComparing(false),
  };
  return (
    <div>
      <div className="flex justify-center pb-4">
        <div className="@container shadow-[0_2px_5px_rgb(0_0_0/0.08),0_16px_34px_rgb(40_34_24/0.16)]" style={{ width: `min(100%, calc(42dvh * ${ratio}))` }}>
          <div style={{ padding: `${border.width}cqw`, background: border.color, aspectRatio: ratio }}>
            <div ref={holder} data-testid="preview" className="size-full touch-pan-y" {...compare} />
          </div>
        </div>
      </div>
      <div className="mb-4.5 flex justify-center gap-2.5 text-[0.9375rem] font-medium">
        <button type="button" className="press glass h-10 rounded-full px-4.5" onClick={rotate}>90° 돌리기</button>
        <button
          type="button" className="press glass h-10 rounded-full px-4.5 select-none disabled:opacity-35" disabled={!changed} aria-pressed={comparing} {...compare}
          onKeyDown={(e) => e.key === " " && setComparing(true)} onKeyUp={() => setComparing(false)} onContextMenu={(e) => e.preventDefault()}
        >누르는 동안 원본</button>
      </div>
      <Segmented label="편집 항목" value={tab} onChange={setTab} options={[["filters", "보정"], ["border", "테두리"]]} />
      <div className="mt-3.5">
        {tab === "filters" ? (
          <>
            <div className="card px-4.5">
              <Switch label="종이 하얗게" hint="누렇거나 그늘진 종이를 정리해요" checked={filters.paper > 0} onChange={(on) => setFilters({ ...filters, paper: on ? 100 : 0 })} />
              {filters.paper > 0 && (paperMissing ? (
                <p role="status" className="border-t border-line py-3 text-sm text-muted">종이 부분을 찾지 못해 적용하지 않았어요. 배경까지 칠한 그림이라면 밝기와 색온도로 맞춰 보세요.</p>
              ) : <RangeRow name="세기" aria-label="세기" min={5} max={100} value={filters.paper} onValue={(paper) => setFilters({ ...filters, paper })} />)}
              {SLIDERS.map(([key, name, min]) => (
                <RangeRow key={key} name={name} aria-label={name} min={min} max={100} value={filters[key]} onValue={(value) => setFilters({ ...filters, [key]: value })} />
              ))}
            </div>
            <button type="button" className="btn-text mt-2 w-full" disabled={!changed} onClick={() => setFilters(NO_FILTERS)}>보정 초기화</button>
          </>
        ) : (
          <BorderPicker value={border} onChange={setBorder} />
        )}
      </div>
    </div>
  );
}
