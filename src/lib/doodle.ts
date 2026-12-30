import type { Doodle } from "./types.ts";

export const DOODLE = { width: 320, height: 200 } as const;
export const DOODLE_COLORS = ["#1c1c1e", "#c4291c", "#d98a1f", "#1f5c4a", "#2f6f9f", "#8a5a9e"] as const;
export const DOODLE_WIDTHS = [3, 7, 14] as const;
const MAX_STROKES = 120;
/** 좌표 개수(x, y 따로 셈) */
export const MAX_COORDS = 5000;

export const coordCount = (doodle: Doodle) => doodle.reduce((n, s) => n + s.p.length, 0);
export const canDraw = (doodle: Doodle) => doodle.length < MAX_STROKES && coordCount(doodle) < MAX_COORDS;

/** 다른 사람의 화면에 그려지므로 형식을 엄격히 확인한다. 틀리면 null. */
export function parseDoodle(v: unknown): Doodle | null {
  if (!Array.isArray(v) || !v.length || v.length > MAX_STROKES) return null;
  const isInt = (n: unknown, max: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;
  const doodle: Doodle = [];
  for (const s of v) {
    if (typeof s !== "object" || s === null || !isInt(s.c, DOODLE_COLORS.length - 1) || !isInt(s.w, DOODLE_WIDTHS.length - 1)) return null;
    if (!Array.isArray(s.p) || s.p.length < 2 || s.p.length % 2) return null;
    if (!s.p.every((n: unknown, i: number) => isInt(n, i % 2 ? DOODLE.height : DOODLE.width))) return null;
    doodle.push({ c: s.c, w: s.w, p: s.p });
  }
  return coordCount(doodle) <= MAX_COORDS + 200 ? doodle : null;
}

/** 점들을 부드럽게 잇는 SVG 경로 */
export function strokePath(p: readonly number[]) {
  if (p.length === 2) return `M${p[0]} ${p[1]}h0.01`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  return `${d}L${p.at(-2)} ${p.at(-1)}`;
}
