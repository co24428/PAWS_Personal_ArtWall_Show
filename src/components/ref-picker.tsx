"use client";

import { useState, type ReactNode } from "react";
import { encode, loadSource, resize } from "@/lib/client/image";
import type { ArtRef } from "@/lib/types";
import { Switch } from "./switch";

export const MAX_REFS = 8;
const REF_MAX = 1600;

/** 고르는 중인 레퍼런스. blob이 있으면 아직 올리지 않은 사진이다. */
export type RefDraft = ArtRef & { url: string; blob?: Blob };

export const releaseRefs = (refs: RefDraft[]) => refs.forEach((r) => r.blob && URL.revokeObjectURL(r.url));

type PickerProps = { value: RefDraft[]; onChange: (update: (refs: RefDraft[]) => RefDraft[]) => void };

function PhotoPicker({ name, hint, inputId, ordered, value, onChange, children }: PickerProps & {
  name: string; hint: string; inputId: string; /** 순서가 중요하면 번호와 앞으로 옮기기 버튼을 보인다 */ ordered?: boolean; children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const add = async (files: File[]) => {
    if (!files.length || busy) return;
    setBusy(true);
    const room = MAX_REFS - value.length;
    let failed = 0;
    for (const file of files.slice(0, room)) {
      try {
        const source = await loadSource(file);
        URL.revokeObjectURL(source.url);
        const canvas = resize(source.canvas, REF_MAX);
        const blob = await encode(canvas, 2_400_000);
        const ref = { id: crypto.randomUUID(), width: canvas.width, height: canvas.height, blob, url: URL.createObjectURL(blob) };
        onChange((refs) => [...refs, ref]);
      } catch {
        failed++;
      }
    }
    setNote([
      failed && `열 수 없는 사진 ${failed}장은 뺐어요.`,
      files.length > room && `${name === "과정" ? "과정은" : "레퍼런스는"} ${MAX_REFS}장까지 넣을 수 있어요.`,
    ].filter(Boolean).join(" "));
    setBusy(false);
  };

  return (
    <div role="group" aria-label={name}>
      <p className="section-label">{name} <span className="font-normal text-muted">선택 · {hint}</span></p>
      <ul className="flex flex-wrap gap-2.5">
        {value.map((ref, i) => (
          <li key={ref.id} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- 임시 파일이거나 권한을 확인하는 주소 */}
            <img src={ref.url} alt={`${name} ${i + 1}`} className="size-20 rounded-xl bg-fill object-cover" />
            <button
              type="button" aria-label={`${name} ${i + 1} 빼기`} className="press absolute -top-2 -right-2 flex size-11 items-start justify-end"
              onClick={() => { releaseRefs([ref]); onChange((refs) => refs.filter((r) => r.id !== ref.id)); setNote(""); }}
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-[#3a3a3c] text-white ring-2 ring-wall">
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
              </span>
            </button>
            {ordered && (
              <span className="mt-0.5 flex h-9 items-center justify-between pl-1 text-sm text-muted">
                {i + 1}
                {i > 0 && (
                  <button
                    type="button" aria-label={`${name} ${i + 1} 앞으로 옮기기`} className="press -mr-1 flex h-9 items-center px-2 text-accent"
                    onClick={() => onChange((refs) => refs.with(i - 1, refs[i]).with(i, refs[i - 1]))}
                  >앞으로</button>
                )}
              </span>
            )}
          </li>
        ))}
        {value.length < MAX_REFS && (
          <li>
            <input id={inputId} type="file" accept="image/*,.heic,.heif" multiple className="peer sr-only" disabled={busy} onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
            <label htmlFor={inputId} className="press flex size-20 cursor-pointer flex-col items-center justify-center rounded-xl bg-paper text-xs font-medium text-muted peer-focus-visible:outline-3 peer-focus-visible:outline-[#6fa593]">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
              {busy ? "여는 중…" : "추가"}
            </label>
          </li>
        )}
      </ul>
      {note && <p role="status" className="mt-2 text-sm text-muted">{note}</p>}
      {children}
    </div>
  );
}

export function RefPicker({ isPrivate, onPrivateChange, isPublic, ...picker }: PickerProps & {
  isPrivate: boolean; onPrivateChange: (isPrivate: boolean) => void; /** 그림의 공개 여부 */ isPublic: boolean;
}) {
  return (
    <PhotoPicker name="레퍼런스" hint={`참고한 사진을 ${MAX_REFS}장까지`} inputId="refs" {...picker}>
      {picker.value.length > 0 && (
        <div className="card mt-3 px-4.5">
          <Switch
            label="레퍼런스는 나만 보기" checked={isPrivate} onChange={onPrivateChange}
            hint={isPrivate ? "다른 사람에게는 레퍼런스가 없는 것처럼 보여요" : isPublic ? "지금은 다른 사람도 볼 수 있어요" : "비공개 그림이라 지금도 나만 볼 수 있어요"}
          />
        </div>
      )}
    </PhotoPicker>
  );
}

export function StepPicker(picker: PickerProps) {
  return <PhotoPicker name="과정" hint={`스케치부터 차례대로 ${MAX_REFS}장까지. 완성 그림은 마지막에 붙어요`} inputId="steps" ordered {...picker} />;
}
