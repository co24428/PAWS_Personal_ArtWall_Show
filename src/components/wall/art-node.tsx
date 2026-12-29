"use client";

import Konva from "konva";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Group, Image as KonvaImage, Rect } from "react-konva";
import { imageSrc } from "@/lib/image-src";
import type { ArtworkThumb, WallItem } from "@/lib/types";

const THUMB_SIDE = 640;

function useImage(src: string) {
  const [image, setImage] = useState<HTMLImageElement>();
  useEffect(() => {
    let active = true;
    const img = new window.Image();
    img.src = src;
    img.decode().then(() => active && setImage(img), () => {});
    return () => { active = false; };
  }, [src]);
  return image;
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
        x={-width / 2} y={-height / 2} width={width} height={height} fill={border ? artwork.border.color : "#e6e9e5"}
        shadowColor="#000" shadowOpacity={0.25} shadowBlur={14} shadowOffsetY={4} perfectDrawEnabled={false}
      />
      {image && (
        <KonvaImage image={image} x={-width / 2 + border} y={-height / 2 + border} width={width - border * 2} height={height - border * 2} perfectDrawEnabled={false} />
      )}
    </Group>
  );
}
