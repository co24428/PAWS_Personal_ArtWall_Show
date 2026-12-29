export type Point = { x: number; y: number };
/** 왼쪽 위부터 시계 방향. 좌표는 사진 크기에 대한 0~1 비율. */
export type Corners = [Point, Point, Point, Point];
export type CropRatio = "square" | "auto" | "postcard";

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** 사진 가운데 놓인 정사각형 */
export function initialCorners(width: number, height: number): Corners {
  const side = Math.min(width, height) * 0.8;
  const [dx, dy] = [side / width / 2, side / height / 2];
  return [
    { x: 0.5 - dx, y: 0.5 - dy }, { x: 0.5 + dx, y: 0.5 - dy },
    { x: 0.5 + dx, y: 0.5 + dy }, { x: 0.5 - dx, y: 0.5 + dy },
  ];
}

export const fullCorners: Corners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];

/** 볼록한 사각형이어야 펼 수 있다. 꼭짓점이 겹치거나 뒤집힌 모양을 막는다. */
export function isValid(c: Corners) {
  return c.every((p, i) => {
    const a = c[(i + 1) % 4];
    const b = c[(i + 2) % 4];
    return (a.x - p.x) * (b.y - a.y) - (a.y - p.y) * (b.x - a.x) > 0.0008;
  });
}

export function moveCorner(corners: Corners, index: number, to: Point): Corners {
  const next = corners.map((p, i) => (i === index ? { x: clamp(to.x), y: clamp(to.y) } : p)) as Corners;
  return isValid(next) ? next : corners;
}

export function moveAll(corners: Corners, dx: number, dy: number): Corners {
  const xs = corners.map((p) => p.x);
  const ys = corners.map((p) => p.y);
  const x = Math.min(1 - Math.max(...xs), Math.max(-Math.min(...xs), dx));
  const y = Math.min(1 - Math.max(...ys), Math.max(-Math.min(...ys), dy));
  return corners.map((p) => ({ x: p.x + x, y: p.y + y })) as Corners;
}

/** 결과를 시계 방향으로 90도씩 돌린다. */
export function rotateCorners(corners: Corners, turns: number): Corners {
  const t = ((turns % 4) + 4) % 4;
  return corners.map((_, i) => corners[(i - t + 4) % 4]) as Corners;
}

const POSTCARD = 148 / 100;

/** 펴낸 그림의 픽셀 크기. 원본 해상도보다 크게 늘리지 않는다. */
export function outputSize(corners: Corners, width: number, height: number, ratio: CropRatio, maxSide: number) {
  const side = (a: Point, b: Point) => Math.hypot((a.x - b.x) * width, (a.y - b.y) * height);
  let w = (side(corners[0], corners[1]) + side(corners[3], corners[2])) / 2;
  let h = (side(corners[1], corners[2]) + side(corners[0], corners[3])) / 2;
  const area = w * h;
  if (ratio === "square") w = h = Math.sqrt(area);
  if (ratio === "postcard") {
    const target = h >= w ? POSTCARD : 1 / POSTCARD;
    w = Math.sqrt(area / target);
    h = w * target;
  }
  const scale = Math.min(1, maxSide / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

/** 결과 이미지의 (0~1, 0~1)을 사진의 위치로 옮기는 3×3 행렬. WebGL용 열 우선 순서. */
export function homography([p0, p1, p2, p3]: Corners): number[] {
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, sx = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, sy = p0.y - p1.y + p2.y - p3.y;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  return [
    p1.x - p0.x + g * p1.x, p1.y - p0.y + g * p1.y, g,
    p3.x - p0.x + h * p3.x, p3.y - p0.y + h * p3.y, h,
    p0.x, p0.y, 1,
  ];
}

export type Filters = { brightness: number; contrast: number; saturation: number; sharpness: number; warmth: number; /** 종이 하얗게(0~100) */ paper: number };
export const NO_FILTERS: Filters = { brightness: 0, contrast: 0, saturation: 0, sharpness: 0, warmth: 0, paper: 0 };

/** 원본에서 완성본을 다시 만들 수 있는 값. 그림과 함께 저장한다. */
export type EditParams = { corners: Corners; ratio: CropRatio; turns: number; filters: Filters };

/** 저장된 편집값을 읽는다. 알아볼 수 없으면 null. */
export function parseEditParams(v: unknown): EditParams | null {
  const p = v as Partial<EditParams> | null | undefined;
  const unit = (n: unknown) => typeof n === "number" && n >= 0 && n <= 1;
  if (!Array.isArray(p?.corners) || p.corners.length !== 4 || !p.corners.every((c) => unit(c?.x) && unit(c?.y)) || !isValid(p.corners)) return null;
  if (!["square", "auto", "postcard"].includes(p.ratio as string)) return null;
  const filters = { ...NO_FILTERS };
  for (const key of Object.keys(filters) as (keyof Filters)[]) {
    const value = p.filters?.[key];
    if (typeof value === "number" && Math.abs(value) <= 100) filters[key] = value;
  }
  return { corners: p.corners, ratio: p.ratio!, turns: Number.isInteger(p.turns) ? p.turns! % 4 : 0, filters };
}
