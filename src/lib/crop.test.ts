import assert from "node:assert/strict";
import { test } from "node:test";
import { fullCorners, homography, initialCorners, isValid, moveAll, moveCorner, NO_FILTERS, outputSize, parseEditParams, rotateCorners, type Corners } from "./crop.ts";

const skewed: Corners = [{ x: 0.2, y: 0.1 }, { x: 0.9, y: 0.25 }, { x: 0.8, y: 0.95 }, { x: 0.05, y: 0.7 }];
const apply = (m: number[], x: number, y: number) => {
  const w = m[2] * x + m[5] * y + m[8];
  return { x: (m[0] * x + m[3] * y + m[6]) / w, y: (m[1] * x + m[4] * y + m[7]) / w };
};

test("원근 보정 행렬은 결과의 네 모서리를 집은 꼭짓점으로 보낸다", () => {
  const m = homography(skewed);
  [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([x, y], i) => {
    const p = apply(m, x, y);
    assert.ok(Math.abs(p.x - skewed[i].x) < 1e-9 && Math.abs(p.y - skewed[i].y) < 1e-9);
  });
});

test("처음 크롭 영역은 픽셀 기준 정사각형", () => {
  const c = initialCorners(3000, 2000);
  assert.ok(isValid(c));
  assert.deepEqual(outputSize(c, 3000, 2000, "auto", 5000), { width: 1600, height: 1600 });
});

test("자동 비율은 집은 모양을 따르고 최대 크기를 넘지 않는다", () => {
  assert.deepEqual(outputSize(fullCorners, 1000, 1480, "auto", 2048), { width: 1000, height: 1480 });
  assert.deepEqual(outputSize(fullCorners, 3000, 1500, "auto", 2048), { width: 2048, height: 1024 });
});

test("엽서 비율은 가로와 세로 방향을 따른다", () => {
  const tall = outputSize(fullCorners, 1000, 1400, "postcard", 2048);
  const wide = outputSize(fullCorners, 1400, 1000, "postcard", 2048);
  assert.ok(Math.abs(tall.height / tall.width - 1.48) < 0.01);
  assert.ok(Math.abs(wide.width / wide.height - 1.48) < 0.01);
});

test("시계 방향으로 돌리면 왼쪽 아래가 왼쪽 위로 온다", () => {
  assert.deepEqual(rotateCorners(skewed, 1)[0], skewed[3]);
  assert.deepEqual(rotateCorners(skewed, 4), skewed);
  assert.deepEqual(rotateCorners(rotateCorners(skewed, 1), 3), skewed);
});

test("꼬인 모양이 되는 이동은 무시하고, 전체 이동은 사진 안에 머문다", () => {
  assert.equal(moveCorner(skewed, 0, { x: 0.95, y: 0.9 }), skewed);
  const moved = moveAll(skewed, 5, -5);
  assert.ok(moved.every((p) => p.x <= 1 + 1e-9 && p.y >= -1e-9));
});

test("저장된 편집값을 읽고, 알 수 없는 값은 거른다", () => {
  const saved = { corners: skewed, ratio: "auto", turns: 3, filters: { ...NO_FILTERS, brightness: 20 } };
  assert.deepEqual(parseEditParams(JSON.parse(JSON.stringify(saved))), saved);
  assert.deepEqual(parseEditParams({ ...saved, filters: { brightness: 999, x: 1 } })?.filters, NO_FILTERS);
  for (const bad of [null, {}, { ...saved, ratio: "x" }, { ...saved, corners: [null, 1, 2, 3] }, { ...saved, corners: [...skewed].reverse() }])
    assert.equal(parseEditParams(bad), null);
});
