"use client";

import { useSyncExternalStore } from "react";
import type { ArtworkThumb, LightId, Wall } from "@/lib/types";
import { lightSvg, shineAt, svgUrl, type Shine } from "@/lib/wall-look";

const everyMinute = (tick: () => void) => {
  const timer = setInterval(tick, 60_000);
  return () => clearInterval(timer);
};

/** 지금 비출 빛. "지금 시간"은 보는 사람의 시계를 따르고, 시계를 알기 전에는 불을 켜지 않는다. */
export function useShine(light: LightId): Shine | null {
  const now = useSyncExternalStore(everyMinute, () => shineAt(new Date().getHours()), () => null);
  return light === "none" ? null : light === "auto" ? now : light;
}

/** 벽과 그림 위에 덮는 빛 */
export function WallLight({ wall, artworks }: { wall: Wall; artworks: ArtworkThumb[] }) {
  const shine = useShine(wall.light);
  if (!shine) return null;
  const ratios = new Map(artworks.map((a) => [a.id, a.imgHeight / a.imgWidth]));
  // eslint-disable-next-line @next/next/no-img-element -- 계산해서 만든 그림
  return <img aria-hidden alt="" data-light={shine} src={svgUrl(lightSvg(wall, shine, ratios))} className="pointer-events-none absolute inset-0 size-full max-w-none" />;
}
