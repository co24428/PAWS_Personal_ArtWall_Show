"use client";

import Konva from "konva";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Group, Image as KonvaImage, Rect, Shape } from "react-konva";
import { frameBox, framePieces, FRAMES, frameSrc } from "@/lib/frames";
import { imageSrc } from "@/lib/image-src";
import type { ArtworkThumb, WallItem } from "@/lib/types";

const THUMB_SIDE = 640;

export function useImage(src: string | null) {
  const [image, setImage] = useState<HTMLImageElement>();
  useEffect(() => {
    if (!src) return;
    let active = true;
    const img = new window.Image();
    img.src = src;
    img.decode().then(() => active && setImage(img), () => {});
    return () => { active = false; };
  }, [src]);
  return src ? image : undefined;
}

export function ArtNode({ item, artwork, pixelScale, onSelect, onDrop, onTransform }: {
  item: WallItem; artwork: ArtworkThumb; pixelScale: number;
  onSelect: () => void; onDrop: (at: { x: number; y: number }) => void;
  onTransform: (change: Pick<WallItem, "x" | "y" | "width" | "rotation">) => void;
}) {
  const ref = useRef<Konva.Group>(null);
  const shown = useRef({ x: item.x, y: item.y });
  // 화면에 썸네일보다 크게 보일 때만 큰 이미지를 받는다. 한 번 받으면 다시 줄이지 않는다.
  const long = Math.max(1, artwork.imgHeight / artwork.imgWidth) * item.width * pixelScale;
  const [large, setLarge] = useState(false);
  if (!large && long > THUMB_SIDE * 1.2) setLarge(true);
  const image = useImage(imageSrc(artwork, large ? "image" : "thumb"));

  const width = item.width;
  const height = (width * artwork.imgHeight) / artwork.imgWidth;
  const border = (width * artwork.border.width) / 100;

  const frameImage = useImage(item.frame && frameSrc(item.frame));
  const box = frameBox(item.frame, width, height);
  const outer = { x: -box.width / 2, y: -box.height / 2, width: box.width, height: box.height };
  const left = outer.x + box.left;
  const top = outer.y + box.top;
  // 그림자는 액자에 가려지는 안쪽 판에서 나온다. 비치거나 네모나지 않은 액자는 판이 드러나므로 그림 크기 그대로 둔다.
  const lip = item.frame && !FRAMES[item.frame].clear && !FRAMES[item.frame].curvy ? 0.6 : 0;

  // 마지막으로 보이던 자리에서 새 자리로 미끄러지게 한다
  const settle = () => {
    const node = ref.current;
    if (!node) return;
    const from = shown.current;
    shown.current = { x: item.x, y: item.y };
    if (Math.hypot(from.x - item.x, from.y - item.y) < 1 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.position({ x: item.x, y: item.y });
      return;
    }
    node.position(from);
    node.to({ x: item.x, y: item.y, duration: 0.32, easing: Konva.Easings.StrongEaseOut });
  };
  useLayoutEffect(settle, [item.x, item.y]);

  return (
    <Group
      ref={ref} id={item.artworkId} name="art" x={item.x} y={item.y} rotation={item.rotation} draggable
      onMouseDown={onSelect} onTouchStart={onSelect}
      onDragEnd={() => {
        const at = ref.current!.position();
        shown.current = at;
        onDrop(at);
        // 같은 칸에 다시 놓으면 값이 그대로라 효과가 실행되지 않으므로 직접 돌려놓는다
        requestAnimationFrame(() => {
          if (shown.current === at) settle();
        });
      }}
      onTransformEnd={() => {
        const node = ref.current!;
        const next = { x: node.x(), y: node.y(), rotation: node.rotation(), width: Math.max(20, width * node.scaleX()) };
        node.scale({ x: 1, y: 1 });
        shown.current = { x: next.x, y: next.y };
        onTransform(next);
      }}
    >
      <Rect
        x={left - box.left * lip} y={top - box.top * lip} width={width + box.left * lip * 2} height={height + box.top * lip * 2} fill={border ? artwork.border.color : "#e6e9e5"}
        shadowColor="#000" shadowOpacity={lip ? 0.45 : 0.25} shadowBlur={lip ? 24 : 14} shadowOffsetY={lip ? 10 : 4} perfectDrawEnabled={false}
      />
      {image && (
        <KonvaImage image={image} x={left + border} y={top + border} width={width - border * 2} height={height - border * 2} perfectDrawEnabled={false} />
      )}
      {item.frame && frameImage && (
        <Shape
          {...outer} listening={false} perfectDrawEnabled={false}
          sceneFunc={(context) => {
            context.setAttr("imageSmoothingQuality", "high");
            for (const p of framePieces(item.frame!, box)) context.drawImage(frameImage, p.sx, p.sy, p.sw, p.sh, p.x, p.y, p.w, p.h);
          }}
        />
      )}
      {/* 액자까지 눌러서 잡을 수 있게 하는 투명한 판 */}
      {item.frame && <Rect {...outer} fill="transparent" perfectDrawEnabled={false} />}
    </Group>
  );
}
