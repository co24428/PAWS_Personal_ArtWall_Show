"use client";

import type { Border } from "@/lib/types";
import { RangeRow } from "./range";
import { Switch } from "./switch";

const COLORS = [["#1c1c1e", "검정"], ["#8c9491", "회색"], ["#6b4630", "갈색"], ["#ffffff", "흰색"]] as const;
export const NO_BORDER: Border = { color: "#1c1c1e", width: 0 };
const DEFAULT_WIDTH = 0.6;

export function BorderPicker({ value, onChange }: { value: Border; onChange: (border: Border) => void }) {
  const isCustom = !COLORS.some(([c]) => c === value.color);
  return (
    <div className="card divide-y divide-line px-4.5">
      <Switch label="테두리" hint="흰 종이가 배경에 묻힐 때 켜 보세요" checked={value.width > 0} onChange={(on) => onChange({ ...value, width: on ? DEFAULT_WIDTH : 0 })} />
      {value.width > 0 && (
        <>
          <div role="group" aria-label="테두리 색" className="flex h-15 items-center">
            <span className="flex-1">색</span>
            {COLORS.map(([color, name]) => (
              <button key={color} type="button" aria-label={name} aria-pressed={value.color === color} onClick={() => onChange({ ...value, color })} className="press grid h-11 w-11.5 place-items-center">
                <Swatch color={color} active={value.color === color} />
              </button>
            ))}
            <label className="press relative grid h-11 w-11.5 place-items-center">
              <input type="color" aria-label="직접 고른 색" value={value.color} onChange={(e) => onChange({ ...value, color: e.target.value })} className="absolute inset-0 size-full cursor-pointer opacity-0" />
              <Swatch color={isCustom ? value.color : "conic-gradient(#d55,#dd5,#5b5,#5bd,#55d,#d5b,#d55)"} active={isCustom} />
            </label>
          </div>
          <RangeRow name="두께" aria-label="테두리 두께" min={0.2} max={6} step={0.2} value={value.width} onValue={(width) => onChange({ ...value, width })} />
        </>
      )}
    </div>
  );
}

export function Swatch({ color, active }: { color: string; active: boolean }) {
  return (
    <span className={`size-8 rounded-full shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.25)] ring-accent ring-offset-2 ring-offset-paper transition-shadow duration-200 ${active ? "ring-2" : "ring-0"}`} style={{ background: color }} />
  );
}
