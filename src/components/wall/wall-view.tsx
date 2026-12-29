"use client";

import Link from "next/link";
import { useState, ViewTransition } from "react";
import { MORPH } from "@/lib/transitions";
import type { ArtworkThumb, Wall } from "@/lib/types";
import { ArtImage } from "../art-image";
import { Segmented } from "../segmented";

/** 감상용 아트월. 좌표를 %로 바꿔 그리므로 어떤 화면에서도 같은 배치로 보인다. */
export function WallView({ wall, artworks }: { wall: Wall; artworks: ArtworkThumb[] }) {
  const [zoom, setZoom] = useState<"fit" | "large">("fit");
  const byId = new Map(artworks.map((a) => [a.id, a]));
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  const width = zoom === "fit" ? `min(100%, calc((100dvh - 15.5rem) * ${wall.width / wall.height}))` : wall.width;
  return (
    <div>
      <div className="mx-auto mb-4 max-w-64">
        <Segmented label="보기 크기" value={zoom} onChange={setZoom} options={[["fit", "화면 맞춤"], ["large", "크게 보기"]]} />
      </div>
      <div
        className={zoom === "large" ? "max-h-[78dvh] overflow-auto overscroll-contain rounded-xl" : undefined}
        tabIndex={zoom === "large" ? 0 : undefined} role={zoom === "large" ? "region" : undefined} aria-label={zoom === "large" ? "크게 보는 아트월" : undefined}
      >
        <ul data-testid="wall" className="relative mx-auto overflow-hidden rounded-lg shadow-lg" style={{ width, aspectRatio: wall.width / wall.height, background: wall.background }}>
          {wall.items.map((item) => {
            const artwork = byId.get(item.artworkId);
            if (!artwork) return null;
            return (
              <li
                key={item.artworkId} className="absolute"
                style={{
                  left: pct(item.x, wall.width), top: pct(item.y, wall.height), width: pct(item.width, wall.width),
                  transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                }}
              >
                <Link href={`/a/${artwork.id}`} className="press-soft block shadow-[0_2px_8px_rgb(0_0_0/0.22)]">
                  <ViewTransition name={`art-${artwork.id}`} share={MORPH} default="none">
                    <ArtImage artwork={artwork} kind={zoom === "large" || item.width / wall.width > 0.45 ? "image" : "thumb"} />
                  </ViewTransition>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
