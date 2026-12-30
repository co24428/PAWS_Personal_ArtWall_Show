"use client";

import { FRAME_IDS, FRAMES, frameBox } from "@/lib/frames";
import type { ArtworkThumb, FrameId } from "@/lib/types";
import { ArtImage } from "../art-image";
import { Framed } from "./framed";

/** 고른 그림에 액자를 끼운 모습을 보며 고른다. */
export function FramePicker({ artwork, value, onChange, onApplyAll, canApplyAll }: {
  artwork: ArtworkThumb | undefined; value: FrameId | null; onChange: (frame: FrameId | null) => void; onApplyAll: () => void; canApplyAll: boolean;
}) {
  if (!artwork) return <p className="px-6 py-9 text-center text-base text-muted md:px-0 md:py-4">벽에 걸린 그림을 누르면 액자를 고를 수 있어요.</p>;
  const image = <ArtImage artwork={artwork} kind="thumb" eager />;
  return (
    <>
      <div role="group" aria-label="액자" className="no-scrollbar flex gap-2 overflow-x-auto px-5 md:grid md:grid-cols-3 md:gap-x-2 md:gap-y-3 md:px-0">
        {[null, ...FRAME_IDS].map((id) => {
          const box = frameBox(id, artwork.imgWidth, artwork.imgHeight);
          return (
            <button key={id ?? "none"} aria-label={id ? FRAMES[id].name : "없음"} aria-pressed={value === id} onClick={() => onChange(id)} className="press flex w-21 shrink-0 flex-col items-center gap-1.5 text-xs font-medium whitespace-nowrap md:w-full">
              <span className={`grid h-21 w-full place-items-center rounded-2xl bg-[#d9ddda] ${value === id ? "outline-2 outline-offset-[-2px] outline-accent" : ""}`}>
                <span className="block drop-shadow-sm" style={{ width: `${4.25 * Math.min(1, box.width / box.height)}rem` }}>
                  {id ? <Framed artwork={artwork} frame={id} small>{image}</Framed> : image}
                </span>
              </span>
              <span className={value === id ? "text-accent" : ""}>{id ? FRAMES[id].name : "없음"}</span>
            </button>
          );
        })}
      </div>
      <button className="btn-text w-full" disabled={!canApplyAll} onClick={onApplyAll}>걸린 그림 모두 이 액자로</button>
    </>
  );
}
