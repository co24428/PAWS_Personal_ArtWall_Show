import assert from "node:assert/strict";
import { test } from "node:test";
import { clampCrop, cropSide, MAX_ZOOM } from "./avatar-crop.ts";

const size = { width: 3000, height: 2000 };

test("프로필 사진은 항상 사진 안에서 잘린다", () => {
  assert.deepEqual(clampCrop({ x: 0, y: 0, zoom: 1 }, size), { x: 1000, y: 1000, zoom: 1 });
  assert.deepEqual(clampCrop({ x: 9999, y: 9999, zoom: 2 }, size), { x: 2500, y: 1500, zoom: 2 });
  assert.deepEqual(clampCrop({ x: 1500, y: 900, zoom: 2 }, size), { x: 1500, y: 900, zoom: 2 });
});

test("확대 범위", () => {
  assert.equal(clampCrop({ x: 0, y: 0, zoom: 0.1 }, size).zoom, 1);
  assert.equal(clampCrop({ x: 0, y: 0, zoom: 99 }, size).zoom, MAX_ZOOM);
  assert.equal(cropSide(size, 2), 1000);
});
