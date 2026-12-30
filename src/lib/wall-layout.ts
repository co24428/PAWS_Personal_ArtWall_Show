import { frameBox } from "./frames.ts";
import type { FrameId, Wall, WallItem } from "./types.ts";

export const PRESETS = {
  phone: { label: "스마트폰", width: 1080, height: 1920, gridCols: 2 },
  web: { label: "웹", width: 1920, height: 1080, gridCols: 4 },
  large: { label: "큰 벽", width: 4000, height: 2000, gridCols: 8 },
} as const;

export const WALL_COLORS = [["세이지", "#b7c2be"], ["아이보리", "#ece9e0"], ["흰색", "#fafaf8"], ["남색", "#3d4c5e"], ["벽돌색", "#a9705f"]] as const;

/** 그림 높이 ÷ 폭 */
export type Ratios = ReadonlyMap<string, number>;
type Point = { x: number; y: number };

export const emptyWall = (preset: keyof typeof PRESETS): Wall => {
  const { width, height, gridCols } = PRESETS[preset];
  return { title: "새 전시", isPublic: true, width, height, gridCols, gridMargin: 40, background: "#ece9e0", material: "paint", light: "none", mode: "grid", items: [] };
};

/** 정사각형 칸으로 된 격자. 남는 세로 공간은 위아래로 나눈다. */
export function gridOf({ width, height, gridCols, gridMargin }: Wall) {
  // 마진이 벽보다 커지는 조합에서도 칸이 사라지지 않게 한다
  const margin = Math.min(gridMargin, (width * 0.5) / (gridCols + 1), height * 0.25);
  const cell = Math.min((width - margin * (gridCols + 1)) / gridCols, height - margin * 2);
  const step = cell + margin;
  const rows = Math.max(1, Math.floor((height - margin) / step));
  const left = (width - gridCols * step + margin) / 2;
  const top = (height - rows * step + margin) / 2;
  const count = rows * gridCols;
  const center = (index: number): Point => ({
    x: left + (index % gridCols) * step + cell / 2,
    y: top + Math.floor(index / gridCols) * step + cell / 2,
  });
  const nearest = ({ x, y }: Point) => {
    const col = Math.min(gridCols - 1, Math.max(0, Math.round((x - left - cell / 2) / step)));
    const row = Math.min(rows - 1, Math.max(0, Math.round((y - top - cell / 2) / step)));
    return row * gridCols + col;
  };
  return { cell, rows, count, center, nearest };
}
type Grid = ReturnType<typeof gridOf>;

/** 액자까지 포함해 칸에 꼭 맞는 그림 폭 */
const fitWidth = (cell: number, ratio: number, frame: FrameId | null) => {
  const box = frameBox(frame, 1, ratio);
  return cell / Math.max(box.width, box.height);
};
const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

function inCell(item: WallItem, index: number, grid: Grid, ratio: number): WallItem {
  return { ...item, ...grid.center(index), width: fitWidth(grid.cell, ratio, item.frame), rotation: 0 };
}

const isInCell = (item: WallItem, grid: Grid, ratio: number) => {
  const target = inCell(item, grid.nearest(item), grid, ratio);
  return near(item.x, target.x) && near(item.y, target.y) && near(item.width, target.width) && near(item.rotation % 360, 0);
};

/** 모든 그림이 지금 격자에 맞춰져 있는지 */
export function isAligned(wall: Wall, ratios: Ratios) {
  const grid = gridOf(wall);
  return wall.items.every((item) => isInCell(item, grid, ratios.get(item.artworkId) ?? 1));
}

/** 보이는 순서(위→아래, 왼쪽→오른쪽)대로 칸에 채운다. 칸이 모자라면 열을 늘린다. */
export function alignToGrid(wall: Wall, ratios: Ratios): Wall {
  let next = wall;
  while (gridOf(next).count < wall.items.length && next.gridCols < 20) next = { ...next, gridCols: next.gridCols + 1 };
  const grid = gridOf(next);
  if (grid.count < wall.items.length) return wall;
  const before = gridOf(wall);
  const order = wall.items
    .map((item, i) => ({ i, cell: before.nearest(item), item }))
    .sort((a, b) => a.cell - b.cell || a.item.y - b.item.y || a.item.x - b.item.x);
  const cellOf = new Map(order.map(({ i }, cell) => [i, cell]));
  return {
    ...next,
    items: wall.items.map((item, i) => inCell(item, cellOf.get(i)!, grid, ratios.get(item.artworkId) ?? 1)),
  };
}

/** 액자와 회전까지 고려해 그림이 차지하는 가로·세로 */
function bounds({ width, rotation, frame }: WallItem, ratio: number) {
  const box = frameBox(frame, width, width * ratio);
  const r = (rotation * Math.PI) / 180;
  const [c, s] = [Math.abs(Math.cos(r)), Math.abs(Math.sin(r))];
  return { w: box.width * c + box.height * s, h: box.width * s + box.height * c };
}

export function isInside(item: WallItem, wall: Wall, ratio: number) {
  const b = bounds(item, ratio);
  return item.x - b.w / 2 >= -1 && item.y - b.h / 2 >= -1 && item.x + b.w / 2 <= wall.width + 1 && item.y + b.h / 2 <= wall.height + 1;
}

/** 벽 안으로 옮긴다. 벽보다 큰 그림은 들어가는 크기로 줄인다. */
export function moveInside(item: WallItem, wall: Wall, ratio: number): WallItem {
  const b = bounds(item, ratio);
  const scale = Math.min(1, wall.width / b.w, wall.height / b.h);
  const [w, h] = [b.w * scale, b.h * scale];
  return {
    ...item,
    width: item.width * scale,
    x: Math.min(wall.width - w / 2, Math.max(w / 2, item.x)),
    y: Math.min(wall.height - h / 2, Math.max(h / 2, item.y)),
  };
}

type Settings = Partial<Pick<Wall, "width" | "height" | "gridCols" | "gridMargin">>;

/** 벽 크기나 격자를 바꾼다. 격자에 맞춰 둔 배치면 새 격자로 다시 맞추고, 자유 배치면 위치를 지킨다. */
export function changeSettings(wall: Wall, settings: Settings, ratios: Ratios): Wall {
  const next = { ...wall, ...settings };
  if (wall.mode === "grid" && isAligned(wall, ratios)) {
    // 새 벽의 비율에 맞춰 순서를 유지한 채 다시 채운다
    const from = gridOf(wall);
    const grid = gridOf(next);
    if (wall.items.every((item) => from.nearest(item) < grid.count) && next.gridCols === wall.gridCols) {
      return { ...next, items: wall.items.map((i) => inCell(i, from.nearest(i), grid, ratios.get(i.artworkId) ?? 1)) };
    }
    const sorted = [...wall.items].sort((a, b) => from.nearest(a) - from.nearest(b));
    let fitted = next;
    while (gridOf(fitted).count < sorted.length && fitted.gridCols < 20) fitted = { ...fitted, gridCols: fitted.gridCols + 1 };
    const target = gridOf(fitted);
    if (target.count >= sorted.length) {
      const cellOf = new Map(sorted.map((item, cell) => [item.artworkId, cell]));
      return {
        ...fitted,
        items: wall.items.map((i) => inCell(i, cellOf.get(i.artworkId)!, target, ratios.get(i.artworkId) ?? 1)),
      };
    }
  }
  return { ...next, items: wall.items.map((i) => moveInside(i, next, ratios.get(i.artworkId) ?? 1)) };
}

/** 그림을 놓는다. 격자 모드에서는 가까운 칸에 붙고, 다른 그림이 있으면 자리를 바꾼다. */
export function dropItem(wall: Wall, artworkId: string, at: Point, ratios: Ratios): Wall {
  const item = wall.items.find((i) => i.artworkId === artworkId);
  if (!item) return wall;
  const ratio = ratios.get(artworkId) ?? 1;
  if (wall.mode === "free") {
    // 벽 밖으로 일부 걸치는 것은 허용하되 중심은 벽 안에 둔다
    const moved = { ...item, x: Math.min(wall.width, Math.max(0, at.x)), y: Math.min(wall.height, Math.max(0, at.y)) };
    return replace(wall, [moved]);
  }
  const grid = gridOf(wall);
  const target = grid.nearest(at);
  const other = wall.items.find((i) => i.artworkId !== artworkId && isInCell(i, grid, ratios.get(i.artworkId) ?? 1) && grid.nearest(i) === target);
  const moved = inCell(item, target, grid, ratio);
  if (!other) return replace(wall, [moved]);
  if (!isInCell(item, grid, ratio)) {
    // 돌려줄 칸이 없으면 밀려난 그림은 빈칸으로 보낸다
    const empty = firstEmptyCell(wall, ratios);
    if (empty === null) return wall;
    return replace(wall, [moved, inCell(other, empty, grid, ratios.get(other.artworkId) ?? 1)]);
  }
  return replace(wall, [moved, inCell(other, grid.nearest(item), grid, ratios.get(other.artworkId) ?? 1)]);
}

function replace(wall: Wall, items: WallItem[]): Wall {
  const byId = new Map(items.map((i) => [i.artworkId, i]));
  return { ...wall, items: wall.items.map((i) => byId.get(i.artworkId) ?? i) };
}

function firstEmptyCell(wall: Wall, ratios: Ratios) {
  const grid = gridOf(wall);
  for (let index = 0; index < grid.count; index++) {
    const c = grid.center(index);
    const taken = wall.items.some((i) => {
      const b = bounds(i, ratios.get(i.artworkId) ?? 1);
      return Math.abs(i.x - c.x) < (grid.cell + b.w) / 2 - 1 && Math.abs(i.y - c.y) < (grid.cell + b.h) / 2 - 1;
    });
    if (!taken) return index;
  }
  return null;
}

/** 새 그림을 건다. 격자 모드에서 빈칸이 없으면 null. 같은 그림은 한 번만 걸 수 있다. */
export function addItem(wall: Wall, artworkId: string, ratios: Ratios, at?: Point): Wall | null {
  if (wall.items.some((i) => i.artworkId === artworkId)) return wall;
  const ratio = ratios.get(artworkId) ?? 1;
  const base: WallItem = { artworkId, x: wall.width / 2, y: wall.height / 2, width: 0, rotation: 0, frame: null };
  if (wall.mode === "grid") {
    const empty = firstEmptyCell(wall, ratios);
    if (empty === null) return null;
    const added = { ...wall, items: [...wall.items, inCell(base, empty, gridOf(wall), ratio)] };
    return at ? dropItem(added, artworkId, at, ratios) : added;
  }
  const width = fitWidth(Math.min(wall.width, wall.height) * 0.35, ratio, null);
  // 이어서 추가할 때 완전히 겹치지 않게 조금씩 비켜 놓는다
  const shift = at ? 0 : (wall.items.length % 6) * wall.width * 0.03;
  const added = { ...wall, items: [...wall.items, { ...base, width, x: base.x + shift, y: base.y + shift }] };
  return at ? dropItem(added, artworkId, at, ratios) : added;
}

/** 액자를 바꾼다. 칸에 맞춰 둔 그림은 액자까지 칸에 들어가게 다시 맞추고, 자유롭게 놓은 그림은 크기를 지킨다. artworkId가 null이면 모두. */
export function setFrame(wall: Wall, artworkId: string | null, frame: FrameId | null, ratios: Ratios): Wall {
  const targets = wall.items.filter((i) => (!artworkId || i.artworkId === artworkId) && i.frame !== frame);
  if (!targets.length) return wall;
  const grid = gridOf(wall);
  return replace(wall, targets.map((item) => {
    const ratio = ratios.get(item.artworkId) ?? 1;
    const next = { ...item, frame };
    return wall.mode === "grid" && isInCell(item, grid, ratio) ? inCell(next, grid.nearest(item), grid, ratio) : next;
  }));
}

export type LayerMove = "front" | "forward" | "backward" | "back";

export function moveLayer(wall: Wall, artworkId: string, move: LayerMove): Wall {
  const from = wall.items.findIndex((i) => i.artworkId === artworkId);
  if (from < 0) return wall;
  const last = wall.items.length - 1;
  const to = { front: last, forward: Math.min(last, from + 1), backward: Math.max(0, from - 1), back: 0 }[move];
  if (to === from) return wall;
  const items = [...wall.items];
  items.splice(to, 0, ...items.splice(from, 1));
  return { ...wall, items };
}
