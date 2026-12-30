"use client";

import { useState } from "react";
import { encode, loadSource, resize } from "@/lib/client/image";
import type { ArtRef } from "@/lib/types";
import { Switch } from "./switch";

export const MAX_REFS = 8;
const REF_MAX = 1600;

/** 고르는 중인 레퍼런스. blob이 있으면 아직 올리지 않은 사진이다. */
export type RefDraft = ArtRef & { url: string; blob?: Blob };

export const releaseRefs = (refs: RefDraft[]) => refs.forEach((r) => r.blob && URL.revokeObjectURL(r.url));

export function RefPicker({ value, onChange, isPrivate, onPrivateChange, isPublic }: {
  value: RefDraft[]; onChange: (update: (refs: RefDraft[]) => RefDraft[]) => void;
  isPrivate: boolean; onPrivateChange: (isPrivate: boolean) => void; /** 그림의 공개 여부 */ isPublic: boolean;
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
      files.length > room && `레퍼런스는 ${MAX_REFS}장까지 넣을 수 있어요.`,
    ].filter(Boolean).join(" "));
    setBusy(false);
  };

  return (
    <div role="group" aria-label="레퍼런스">
      <p className="section-label">레퍼런스 <span className="font-normal text-muted">선택 · 참고한 사진을 {MAX_REFS}장까지</span></p>
      <ul className="flex flex-wrap gap-2">
        {value.map((ref, i) => (
          <li key={ref.id} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- 임시 파일이거나 권한을 확인하는 주소 */}
            <img src={ref.url} alt={`레퍼런스 ${i + 1}`} className="size-20 rounded-xl bg-fill object-cover" />
            <button
              type="button" aria-label={`레퍼런스 ${i + 1} 빼기`} className="press absolute -top-2 -right-2 flex size-11 items-start justify-end"
              onClick={() => { releaseRefs([ref]); onChange((refs) => refs.filter((r) => r.id !== ref.id)); setNote(""); }}
            >
              <span className="flex size-6 items-center justify-center rounded-full bg-[#3a3a3c] text-white ring-2 ring-wall">
                <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
              </span>
            </button>
          </li>
        ))}
        {value.length < MAX_REFS && (
          <li>
            <input id="refs" type="file" accept="image/*,.heic,.heif" multiple className="peer sr-only" disabled={busy} onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
            <label htmlFor="refs" className="press flex size-20 cursor-pointer flex-col items-center justify-center rounded-xl bg-paper text-xs font-medium text-muted peer-focus-visible:outline-3 peer-focus-visible:outline-[#6fa593]">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
              {busy ? "여는 중…" : "추가"}
            </label>
          </li>
        )}
      </ul>
      {note && <p role="status" className="mt-2 text-sm text-muted">{note}</p>}
      {value.length > 0 && (
        <div className="card mt-3 px-4.5">
          <Switch
            label="레퍼런스는 나만 보기" checked={isPrivate} onChange={onPrivateChange}
            hint={isPrivate ? "다른 사람에게는 레퍼런스가 없는 것처럼 보여요" : isPublic ? "지금은 다른 사람도 볼 수 있어요" : "비공개 그림이라 지금도 나만 볼 수 있어요"}
          />
        </div>
      )}
    </div>
  );
}
