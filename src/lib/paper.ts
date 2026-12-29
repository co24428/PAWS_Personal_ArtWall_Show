/**
 * 사진 속 종이의 색과 그늘. 위치(-1~1)에 대한 2차 곡면으로, 채널마다 exp(k·[1, x, y, x², xy, y²])이다.
 * 매끈한 곡면이라 채색한 부분을 종이로 착각해 얼룩을 만들지 않는다. 대신 경계가 또렷한 그림자는 지우지 못한다.
 */
export type Paper = { k: number[][]; min: number[]; max: number[] };

const TILE = 8;
const basis = (x: number, y: number) => [1, x, y, x * x, x * y, y * y];
const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

type Tile = { at: number[]; rgb: number[]; luma: number };

/** 칸마다 가장 밝은 1/4의 평균. 선이 지나가도 그 사이의 종이 색이 잡힌다. */
function tilesOf(pixels: Uint8Array, width: number, height: number): Tile[] {
  const tiles: Tile[] = [];
  for (let ty = 0; ty + TILE <= height; ty += TILE) {
    for (let tx = 0; tx + TILE <= width; tx += TILE) {
      const list: number[][] = [];
      for (let y = ty; y < ty + TILE; y++) {
        for (let x = tx; x < tx + TILE; x++) {
          const i = (y * width + x) * 4;
          list.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
        }
      }
      const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      const top = list.sort((a, b) => luma(b) - luma(a)).slice(0, list.length / 4);
      const rgb = [0, 1, 2].map((c) => Math.log(Math.max(4, top.reduce((sum, p) => sum + p[c], 0) / top.length) / 255));
      tiles.push({
        at: basis(((tx + TILE / 2) / width) * 2 - 1, ((ty + TILE / 2) / height) * 2 - 1),
        rgb, luma: Math.log(Math.max(4, luma(rgb.map((v) => Math.exp(v) * 255))) / 255),
      });
    }
  }
  return tiles;
}

/** 가중 최소제곱. 데이터가 없는 구석에서 휘지 않게 2차 항을 조금 누른다. */
function fit(tiles: Tile[], value: (t: Tile) => number, weight: (t: Tile, i: number) => number): number[] {
  const n = 6;
  const m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0));
  let total = 0;
  tiles.forEach((t, i) => {
    const w = weight(t, i);
    total += w;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) m[r][c] += w * t.at[r] * t.at[c];
      m[r][n] += w * t.at[r] * value(t);
    }
  });
  for (let i = 1; i < n; i++) m[i][i] += total * (i < 3 ? 0.0005 : 0.004);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
    [m[i], m[p]] = [m[p], m[i]];
    const pivot = m[i][i] || 1e-9;
    for (let c = i; c <= n; c++) m[i][c] /= pivot;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = m[r][i];
      for (let c = i; c <= n; c++) m[r][c] -= f * m[i][c];
    }
  }
  return m.map((row) => row[n]);
}

/** 종이를 찾는다. 종이가 거의 안 보이거나 배경까지 채색한 그림이면 null. pixels는 위쪽 줄부터 RGBA. */
export function estimatePaper(pixels: Uint8Array, width: number, height: number): Paper | null {
  const tiles = tilesOf(pixels, width, height);
  if (tiles.length < 12) return null;

  // 종이는 주변에서 가장 밝다. 곡면보다 어두운 칸의 무게를 줄여 가며 밝은 쪽에 맞춘다.
  let surface = fit(tiles, (t) => t.luma, () => 1);
  for (let i = 0; i < 30; i++) {
    const current = surface;
    surface = fit(tiles, (t) => t.luma, (t) => (t.luma > dot(current, t.at) - 0.02 ? 1 : 0.02));
  }
  const near = tiles.filter((t) => Math.abs(t.luma - dot(surface, t.at)) < 0.1);
  if (!near.length) return null;
  // 밝기가 비슷해도 색이 다르면 칠한 부분이다
  const tint = [0, 2].map((c) => median(near.map((t) => t.rgb[c] - t.rgb[1])));
  const paper = near.filter((t) => Math.abs(t.rgb[0] - t.rgb[1] - tint[0]) < 0.08 && Math.abs(t.rgb[2] - t.rgb[1] - tint[1]) < 0.1);
  if (paper.length < tiles.length * 0.12) return null;

  const [r, g, b] = [0, 1, 2].map((c) => Math.exp(median(paper.map((t) => t.rgb[c]))));
  const spread = Math.max(r, g, b) / Math.min(r, g, b);
  // 전구 불빛의 누런 종이는 받아들이고, 파랑이나 초록처럼 칠한 배경은 거른다
  const isWarm = r >= g * 0.97 && g >= b * 0.97;
  if (spread > (isWarm ? 1.9 : 1.35) || g < 0.2) return null;

  const range = (c: number, pick: (...v: number[]) => number) => Math.exp(paper.reduce((v, t) => pick(v, t.rgb[c]), paper[0].rgb[c]));
  return {
    k: [0, 1, 2].map((c) => fit(paper, (t) => t.rgb[c], () => 1)),
    min: [0, 1, 2].map((c) => range(c, Math.min) * 0.9),
    max: [0, 1, 2].map((c) => Math.min(1, range(c, Math.max) * 1.05)),
  };
}

/** (0~1, 0~1) 위치의 종이 색. 셰이더와 같은 계산이며 테스트에 쓴다. */
export const paperAt = ({ k, min, max }: Paper, u: number, v: number) =>
  k.map((row, c) => Math.min(max[c], Math.max(min[c], Math.exp(dot(row, basis(u * 2 - 1, v * 2 - 1))))));
