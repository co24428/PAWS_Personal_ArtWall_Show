"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import { wallStyle } from "@/lib/wall-look";
import { MORPH } from "@/lib/transitions";
import { frameBox } from "@/lib/frames";
import type { ArtworkThumb, Wall } from "@/lib/types";
import { ArtImage } from "../art-image";
import { WallLight } from "./wall-light";
import { FRAME_SHADOW, Framed } from "./framed";
import { ExpandIcon, FitIcon } from "../icons";

/** 감상용 아트월. 좌표를 %로 바꿔 그리므로 어떤 화면에서도 같은 배치로 보인다. */
export function WallView({ wall, artworks }: { wall: Wall; artworks: ArtworkThumb[] }) {
  const [zoom, setZoom] = useState<"fit" | "large">("fit");
  const byId = new Map(artworks.map((a) => [a.id, a]));
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  const width = zoom === "fit" ? `min(100%, calc((100dvh - 13.5rem) * ${wall.width / wall.height}))` : wall.width;
  return (
    <div className="relative mx-auto" style={zoom === "fit" ? { width } : undefined}>
      <div
        className={zoom === "large" ? "max-h-[calc(100dvh-13.5rem)] overflow-auto overscroll-contain rounded-[22px]" : undefined}
        tabIndex={zoom === "large" ? 0 : undefined} role={zoom === "large" ? "region" : undefined} aria-label={zoom === "large" ? "크게 보는 전시" : undefined}
      >
        <ul data-testid="wall" className="relative mx-auto overflow-hidden rounded-[22px] shadow-[0_0_0_0.5px_rgb(0_0_0/0.05),0_12px_30px_rgb(30_40_36/0.14)]" style={{ width: zoom === "fit" ? "100%" : width, aspectRatio: wall.width / wall.height, ...wallStyle(wall) }}>
          {wall.items.map((item) => {
            const artwork = byId.get(item.artworkId);
            if (!artwork) return null;
            const picture = (
              <ViewTransition name={`art-${artwork.id}`} share={MORPH} default="none">
                <ArtImage artwork={artwork} kind={zoom === "large" || item.width / wall.width > 0.45 ? "image" : "thumb"} />
              </ViewTransition>
            );
            return (
              <li
                key={item.artworkId} className="absolute"
                style={{
                  left: pct(item.x, wall.width), top: pct(item.y, wall.height), width: pct(frameBox(item.frame, item.width, (item.width * artwork.imgHeight) / artwork.imgWidth).width, wall.width),
                  transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                }}
              >
                <Link href={`/a/${artwork.id}`} className={`press-soft block ${item.frame ? FRAME_SHADOW : "shadow-[0_2px_4px_rgb(20_30_26/0.16),0_8px_18px_rgb(20_30_26/0.16)]"}`}>
                  {item.frame ? <Framed artwork={artwork} frame={item.frame}>{picture}</Framed> : picture}
                </Link>
              </li>
            );
          })}
          {wall.light !== "none" && <li role="presentation" className="pointer-events-none absolute inset-0"><WallLight wall={wall} artworks={artworks} /></li>}
        </ul>
      </div>
      <button className="btn-round absolute right-3 bottom-3" aria-label={zoom === "fit" ? "크게 보기" : "화면에 맞추기"} onClick={() => setZoom(zoom === "fit" ? "large" : "fit")}>
        {zoom === "fit" ? <ExpandIcon /> : <FitIcon />}
      </button>
    </div>
  );
}
