import { ViewTransition } from "react";
import { wallStyle } from "@/lib/wall-look";
import { MORPH } from "@/lib/transitions";
import { frameBox } from "@/lib/frames";
import type { Exhibition } from "@/lib/types";
import { ArtImage } from "../art-image";
import { WallLight } from "./wall-light";
import { FRAME_SHADOW, Framed } from "./framed";

/** 목록에 쓰는 작은 벽. moving에 있는 그림만 다른 화면과 이어지는 이동 효과를 낸다. */
export function WallPreview({ exhibition: { wall, artworks }, moving }: { exhibition: Exhibition; moving?: ReadonlySet<string> }) {
  const byId = new Map(artworks.map((a) => [a.id, a]));
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  return (
    <span className="relative block size-full overflow-hidden rounded-[18px] shadow-[0_0_0_0.5px_rgb(0_0_0/0.05),0_8px_20px_rgb(30_40_36/0.12)]" style={wallStyle(wall)}>
      {wall.items.map((item) => {
        const artwork = byId.get(item.artworkId);
        if (!artwork) return null;
        const image = <ArtImage artwork={artwork} kind="thumb" />;
        const picture = moving?.has(artwork.id) ? <ViewTransition name={`art-${artwork.id}`} share={MORPH} default="none">{image}</ViewTransition> : image;
        return (
          <span
            key={item.artworkId} className={`absolute block ${item.frame ? FRAME_SHADOW : "shadow-[0_2px_5px_rgb(20_30_26/0.2)]"}`}
            style={{
              left: pct(item.x, wall.width), top: pct(item.y, wall.height), width: pct(frameBox(item.frame, item.width, (item.width * artwork.imgHeight) / artwork.imgWidth).width, wall.width),
              transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
            }}
          >
            {item.frame ? <Framed artwork={artwork} frame={item.frame} small>{picture}</Framed> : picture}
          </span>
        );
      })}
      <WallLight wall={wall} artworks={artworks} />
      {!wall.items.length && <span className="absolute inset-0 flex items-center justify-center text-sm text-muted mix-blend-difference invert">빈 벽</span>}
    </span>
  );
}
