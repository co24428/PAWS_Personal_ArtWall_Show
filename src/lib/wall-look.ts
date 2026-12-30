import { frameBox } from "./frames.ts";
import type { LightId, MaterialId, Wall } from "./types.ts";

type Material = { name: string; /** 무늬 한 조각이 벽에서 차지하는 크기 */ tile?: readonly [number, number] };
/** 무늬는 흑백 반투명 이미지라 벽 색이 그대로 비친다. */
export const MATERIALS: Record<MaterialId, Material> = {
  paint: { name: "페인트" },
  stripe: { name: "줄무늬 벽지", tile: [160, 160] },
  floral: { name: "꽃무늬 벽지", tile: [260, 260] },
  brick: { name: "벽돌", tile: [560, 373] },
  concrete: { name: "콘크리트", tile: [900, 900] },
};
export const MATERIAL_IDS = Object.keys(MATERIALS) as MaterialId[];
export const materialSrc = (id: MaterialId) => (MATERIALS[id].tile ? `/walls/${id}.webp` : null);

export const LIGHTS: Record<LightId, string> = { none: "없음", auto: "지금 시간", morning: "아침", day: "낮", evening: "노을", night: "밤" };
export const LIGHT_IDS = Object.keys(LIGHTS) as LightId[];

const oneOf = <T extends string>(ids: readonly T[], fallback: T) => (v: unknown): T => (ids as readonly unknown[]).includes(v) ? (v as T) : fallback;
export const toMaterial = oneOf(MATERIAL_IDS, "paint");
export const toLight = oneOf(LIGHT_IDS, "none");

export type Shine = Exclude<LightId, "none" | "auto">;
export const shineAt = (hour: number): Shine => (hour >= 6 && hour < 10 ? "morning" : hour >= 10 && hour < 17 ? "day" : hour >= 17 && hour < 20 ? "evening" : "night");

/** 벽의 색과 무늬. 크기를 %로 적어 벽이 어떤 크기로 보여도 무늬 비율이 같다. */
export function wallStyle({ background, material, width, height }: Pick<Wall, "background" | "material" | "width" | "height">) {
  const { tile } = MATERIALS[material];
  return {
    backgroundColor: background,
    ...(tile && { backgroundImage: `url(${materialSrc(material)})`, backgroundSize: `${(tile[0] / width) * 100}% ${(tile[1] / height) * 100}%` }),
  };
}

const n = (v: number) => Number(v.toFixed(1));

/** 창으로 들어온 빛 네 칸을 비스듬히 비춘다. */
function windowLight(w: number, h: number, color: string, opacity: number, slant: number) {
  const s = Math.min(w, h);
  const [pw, ph, gap] = [s * 0.3, s * 0.36, s * 0.035];
  const panes = [0, 1].flatMap((x) => [0, 1].map((y) => `<rect x="${n(x * (pw + gap))}" y="${n(y * (ph + gap))}" width="${n(pw)}" height="${n(ph)}"/>`)).join("");
  return `<g fill="${color}" opacity="${opacity}" filter="url(#b)" transform="translate(${n(w * 0.12)} ${n(h * 0.1)}) skewX(${slant}) skewY(6)">${panes}</g>`;
}

/** 벽 위에 덮는 빛과 그늘. 보기 화면과 편집기가 같은 그림을 쓰도록 SVG로 만든다. */
export function lightSvg(wall: Pick<Wall, "width" | "height" | "items">, shine: Shine, ratios: ReadonlyMap<string, number>) {
  const { width: w, height: h } = wall;
  const full = (fill: string, extra = "") => `<rect width="${w}" height="${h}" fill="${fill}"${extra}/>`;
  const stops = (...list: [number, string, number][]) => list.map(([at, color, o]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${o}"/>`).join("");
  const blur = `<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n(Math.min(w, h) * 0.008)}"/></filter>`;
  const shapes: Record<Shine, () => string> = {
    morning: () => `<defs>${blur}<linearGradient id="g" x2="1" y2="1">${stops([0, "#fff1c9", 0.34], [0.55, "#fff1c9", 0.04], [1, "#53607a", 0.16])}</linearGradient></defs>${full("url(#g)")}${windowLight(w, h, "#fff6da", 0.3, -14)}`,
    day: () => `<defs><linearGradient id="g" x2="0" y2="1">${stops([0, "#ffffff", 0.3], [0.45, "#ffffff", 0.04], [1, "#3b4250", 0.12])}</linearGradient></defs>${full("url(#g)")}`,
    evening: () => `<defs>${blur}<linearGradient id="g" x2="1" y2="0.7">${stops([0, "#ff9a3d", 0.34], [0.5, "#f0713a", 0.2], [1, "#4b2f5e", 0.34])}</linearGradient></defs>${full("url(#g)")}${windowLight(w, h, "#ffc36b", 0.34, -32)}`,
    night: () => {
      // 그림마다 작은 조명이 하나씩 켜진다
      const pools = wall.items.map((i) => {
        const box = frameBox(i.frame, i.width, i.width * (ratios.get(i.artworkId) ?? 1));
        const r = Math.hypot(box.width, box.height) / 2;
        return [n(i.x), n(i.y), n(r * 1.45)];
      });
      const circles = (fill: string) => pools.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${fill})"/>`).join("");
      return `<defs><radialGradient id="k">${stops([0, "#000", 1], [0.55, "#000", 0.85], [1, "#000", 0])}</radialGradient><radialGradient id="y" cy="0.38" r="0.38">${stops([0, "#ffdf9e", 0.24], [1, "#ffdf9e", 0])}</radialGradient><mask id="m">${full("#fff")}${circles("k")}</mask></defs>${full("#10162b", ' opacity="0.62" mask="url(#m)"')}${circles("y")}`;
    },
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${shapes[shine]()}</svg>`;
}
export const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
