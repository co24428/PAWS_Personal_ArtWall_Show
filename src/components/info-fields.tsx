"use client";

import type { ReactNode } from "react";
import { entries, MEDIA, SIZES, SUBJECTS } from "@/lib/catalog";
import { today } from "@/lib/dates";
import type { ArtworkInfo } from "@/lib/types";
import { Chip } from "./chip";
import { TopicChips } from "./topic-chips";
import { Switch } from "./switch";

export const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

export type DraftInfo = Omit<ArtworkInfo, "border">;

/** thumb는 제목 옆에 놓는 작은 그림 */
export function InfoFields({ value, onChange, thumb }: { value: DraftInfo; onChange: (value: DraftInfo) => void; thumb: ReactNode }) {
  const set = (patch: Partial<DraftInfo>) => onChange({ ...value, ...patch });
  const mm = (text: string) => (text ? Number(text) : null);
  const plain = "w-full bg-transparent text-base outline-none placeholder:text-[#8a8a8e]";
  return (
    <div className="space-y-6">
      <div className="card divide-y divide-line px-4.5 focus-within:outline-3 focus-within:outline-[#6fa593]">
        <div className="flex items-center gap-4 py-3.5">
          <div className="flex w-15.5 shrink-0 justify-center">{thumb}</div>
          <div className="min-w-0 flex-1">
            <label htmlFor="title" className="text-sm text-muted">제목</label>
            <input id="title" className={`${plain} h-10 text-xl font-semibold`} maxLength={60} value={value.title} onChange={(e) => set({ title: e.target.value })} placeholder="선택 입력" />
          </div>
        </div>
        <textarea aria-label="설명" className={`${plain} block resize-none py-3.5`} rows={2} maxLength={1000} value={value.description} onChange={(e) => set({ description: e.target.value })} placeholder="설명 (선택 입력)" />
      </div>
      <Group label="대상">
        {entries(SUBJECTS).map(([key, name]) => <Chip light key={key} active={value.subjects.includes(key)} onClick={() => set({ subjects: toggle(value.subjects, key) })}>{name}</Chip>)}
      </Group>
      <Group label="재료">
        {entries(MEDIA).map(([key, name]) => <Chip light key={key} active={value.media.includes(key)} onClick={() => set({ media: toggle(value.media, key) })}>{name}</Chip>)}
      </Group>
      <div>
        <Group label="크기">
          {entries(SIZES).map(([key, { label, mm }]) => (
            <Chip light key={key} active={value.sizeType === key} onClick={() => set({ sizeType: value.sizeType === key ? null : key })}>{label}{mm && ` ${mm[0]}×${mm[1]}`}</Chip>
          ))}
        </Group>
        {value.sizeType === "custom" && (
          <div className="mt-3 flex items-center gap-2">
            <input type="number" inputMode="numeric" min={1} max={10000} aria-label="가로(mm)" placeholder="가로" className="input" value={value.widthMm ?? ""} onChange={(e) => set({ widthMm: mm(e.target.value) })} />
            ×
            <input type="number" inputMode="numeric" min={1} max={10000} aria-label="세로(mm)" placeholder="세로" className="input" value={value.heightMm ?? ""} onChange={(e) => set({ heightMm: mm(e.target.value) })} />
            mm
          </div>
        )}
      </div>
      <Group label="주제"><TopicChips value={value.topic} onChange={(topic) => set({ topic })} /></Group>
      <div className="card divide-y divide-line px-4.5">
        <label className="flex h-14 items-center justify-between gap-3">
          그린 날
          <input type="date" required min="1900-01-01" max={today()} value={value.drawnOn} onChange={(e) => e.target.value && set({ drawnOn: e.target.value })} className="h-11 bg-transparent text-right text-base" />
        </label>
        <Switch label="공개" hint={value.isPublic ? "다른 사람도 볼 수 있어요" : "나만 볼 수 있어요"} checked={value.isPublic} onChange={(isPublic) => set({ isPublic })} />
      </div>
    </div>
  );
}

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <div role="group" aria-label={label}>
    <p className="section-label">{label}</p>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);
