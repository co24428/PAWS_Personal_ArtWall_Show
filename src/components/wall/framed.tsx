import type { ReactNode } from "react";
import { frameBox, framePieces, frameSrc, SOURCE } from "@/lib/frames";
import type { ArtworkThumb, FrameId } from "@/lib/types";

/** 그림에 액자를 두른다. 부모 폭이 액자의 바깥 폭이 된다. */
export function Framed({ artwork, frame, small, children }: { artwork: ArtworkThumb; frame: FrameId; /** 작은 화면용 이미지 */ small?: boolean; children: ReactNode }) {
  const box = frameBox(frame, artwork.imgWidth, artwork.imgHeight);
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  return (
    <span data-frame={frame} className="relative block" style={{ aspectRatio: box.width / box.height }}>
      <span className="absolute block" style={{ left: pct(box.left, box.width), width: pct(artwork.imgWidth, box.width), top: pct(box.top, box.height) }}>{children}</span>
      {/* border-image는 조각마다 픽셀을 반올림해 이음매가 어긋나므로 직접 놓는다 */}
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 ${box.width} ${box.height}`} preserveAspectRatio="none">
        {framePieces(frame, box).map((p, i) => (
          <svg key={i} x={p.x} y={p.y} width={p.w} height={p.h} viewBox={`${p.sx} ${p.sy} ${p.sw} ${p.sh}`} preserveAspectRatio="none">
            <image href={frameSrc(frame, small)} width={SOURCE} height={SOURCE} />
          </svg>
        ))}
      </svg>
    </span>
  );
}

/** 액자 모양을 따라가는 그림자 */
export const FRAME_SHADOW = "drop-shadow-[0_3px_4px_rgb(20_28_26/0.32)]";
