import assert from "node:assert/strict";
import { test } from "node:test";
import { estimatePaper, paperAt } from "./paper.ts";

const [W, H] = [128, 192];
type Color = [number, number, number];

/** 그늘진 누런 종이 위에 paint를 칠한 사진. paint가 null이면 종이. */
function photo(paint: (u: number, v: number) => Color | null, tint: Color = [0.95, 0.88, 0.74]) {
  const light = (u: number, v: number) => 1 - 0.45 * u - 0.12 * v * v;
  const pixels = new Uint8Array(W * H * 4);
  let seed = 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [u, v] = [(x + 0.5) / W, (y + 0.5) / H];
    const color = paint(u, v) ?? [1, 1, 1];
    seed = (seed * 16807) % 2147483647;
    const noise = ((seed / 2147483647) - 0.5) * 6;
    for (let c = 0; c < 3; c++) pixels[(y * W + x) * 4 + c] = Math.min(255, Math.max(0, 255 * tint[c] * light(u, v) * color[c] + noise));
  }
  return { pixels, expected: (u: number, v: number) => tint.map((t) => t * light(u, v)) };
}

function assertFlat(paint: (u: number, v: number) => Color | null, tolerance: number) {
  const { pixels, expected } = photo(paint);
  const paper = estimatePaper(pixels, W, H);
  assert.ok(paper);
  for (const u of [0.03, 0.3, 0.6, 0.97]) for (const v of [0.03, 0.5, 0.97]) {
    const want = expected(u, v);
    paperAt(paper, u, v).forEach((got, c) => assert.ok(Math.abs(got / want[c] - 1) < tolerance, `(${u}, ${v}) ${c}: ${got.toFixed(3)} / ${want[c].toFixed(3)}`));
  }
}

test("그늘진 누런 빈 종이의 색을 찾는다", () => assertFlat(() => null, 0.07));

test("펜 선이 있어도 종이 색을 찾는다", () => assertFlat((u, v) => ((u * 40) % 4 < 0.8 || (v * 50) % 5 < 0.8 ? [0.12, 0.12, 0.14] : null), 0.06));

test("넓게 칠한 부분은 종이로 보지 않는다", () => {
  assertFlat((u, v) => (u > 0.25 && u < 0.75 && v > 0.2 && v < 0.8 ? [0.35, 0.5, 0.75] : null), 0.07);
  assertFlat((u, v) => (v > 0.55 ? [0.95, 0.8, 0.35] : null), 0.14);
});

test("배경까지 칠한 그림에서는 종이를 찾지 않는다", () => {
  assert.equal(estimatePaper(photo(() => [0.35, 0.6, 1], [1, 1, 1]).pixels, W, H), null);
  assert.equal(estimatePaper(photo(() => [0.12, 0.12, 0.12], [1, 1, 1]).pixels, W, H), null);
});
