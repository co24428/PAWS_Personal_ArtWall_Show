"use client";

import { entries, MEDIA, SIZES, SUBJECTS } from "@/lib/catalog";
import type { ArtworkInfo } from "@/lib/types";
import { Switch } from "./switch";

export function Chip({ active, onClick, disabled, children }: { active: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} disabled={disabled} className={`press disabled:opacity-35 min-h-10 shrink-0 rounded-full px-4 text-sm font-medium ${active ? "bg-accent text-white" : "bg-fill text-ink"}`}>
      {children}
    </button>
  );
}

export const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export type DraftInfo = Omit<ArtworkInfo, "border">;

export function InfoFields({ value, onChange }: { value: DraftInfo; onChange: (value: DraftInfo) => void }) {
  const set = (patch: Partial<DraftInfo>) => onChange({ ...value, ...patch });
  const mm = (text: string) => (text ? Number(text) : null);
  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="label">대상 <span className="font-normal text-muted">여러 개 고를 수 있어요</span></legend>
        <div className="flex flex-wrap gap-2">
          {entries(SUBJECTS).map(([key, name]) => (
            <Chip key={key} active={value.subjects.includes(key)} onClick={() => set({ subjects: toggle(value.subjects, key) })}>{name}</Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">재료 <span className="font-normal text-muted">여러 개 고를 수 있어요</span></legend>
        <div className="flex flex-wrap gap-2">
          {entries(MEDIA).map(([key, name]) => (
            <Chip key={key} active={value.media.includes(key)} onClick={() => set({ media: toggle(value.media, key) })}>{name}</Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">크기 <span className="font-normal text-muted">선택</span></legend>
        <div className="flex flex-wrap gap-2">
          {entries(SIZES).map(([key, { label, mm }]) => (
            <Chip key={key} active={value.sizeType === key} onClick={() => set({ sizeType: value.sizeType === key ? null : key })}>
              {label}{mm && <span className="ml-1.5 font-normal opacity-75">{mm[0]}×{mm[1]}</span>}
            </Chip>
          ))}
        </div>
        {value.sizeType === "custom" && (
          <div className="mt-3 flex items-center gap-2">
            <input type="number" inputMode="numeric" min={1} max={10000} aria-label="가로(mm)" placeholder="가로" className="input" value={value.widthMm ?? ""} onChange={(e) => set({ widthMm: mm(e.target.value) })} />
            ×
            <input type="number" inputMode="numeric" min={1} max={10000} aria-label="세로(mm)" placeholder="세로" className="input" value={value.heightMm ?? ""} onChange={(e) => set({ heightMm: mm(e.target.value) })} />
            mm
          </div>
        )}
      </fieldset>
      <div>
        <label htmlFor="title" className="label">제목 <span className="font-normal text-muted">선택</span></label>
        <input id="title" className="input" maxLength={60} value={value.title} onChange={(e) => set({ title: e.target.value })} />
      </div>
      <div>
        <label htmlFor="description" className="label">설명 <span className="font-normal text-muted">선택</span></label>
        <textarea id="description" className="input" rows={3} maxLength={1000} value={value.description} onChange={(e) => set({ description: e.target.value })} />
      </div>
      <Switch label="공개" hint={value.isPublic ? "다른 사람도 볼 수 있어요" : "나만 볼 수 있어요"} checked={value.isPublic} onChange={(isPublic) => set({ isPublic })} />
    </div>
  );
}
