import assert from "node:assert/strict";
import { test } from "node:test";
import { avoidRepeat, shuffle, sizeOf, takeColumn } from "./stream.ts";
import type { StreamItem } from "./types.ts";

const view = { width: 390, height: 610 };
const art = (id: string, longMm: number | null, imgWidth = 1000, imgHeight = 1480) => ({ id, longMm, imgWidth, imgHeight }) as StreamItem;

test("화면 크기는 실제 크기에 비례한다", () => {
  const postcard = sizeOf(art("a", 148), view);
  const a4 = sizeOf(art("b", 297), view);
  assert.ok(Math.abs(postcard.height - 148) < 0.01);
  assert.ok(Math.abs(a4.height / postcard.height - 297 / 148) < 0.01);
  assert.deepEqual(sizeOf(art("c", null), view), postcard, "크기가 없으면 엽서");
});

test("가로 그림은 긴 변이 가로이고 화면 폭을 넘지 않는다", () => {
  const wide = sizeOf(art("a", 210, 1480, 1000), view);
  assert.ok(Math.abs(wide.width - 210) < 0.01 && wide.height < wide.width);
  assert.ok(sizeOf(art("b", 5000, 3000, 1000), view).width <= view.width);
});

test("작은 그림은 쌓고 큰 그림은 혼자 걸며, 겹치거나 밖으로 나가지 않는다", () => {
  const small = takeColumn([art("a", 148), art("b", 148), art("c", 148)], view, 1, 0)!;
  assert.equal(small.placed.length, 3);
  assert.equal(takeColumn([art("a", 580), art("b", 105)], view, 1, 0)!.placed.length, 1);
  for (let i = 0; i < 200; i++) {
    const queue = shuffle([art("a", 105), art("b", 148, 1480, 1000), art("c", 297), art("d", 74), art("e", 420)]);
    const column = takeColumn(queue, view, i, 0)!;
    column.placed.forEach((p, n) => {
      assert.ok(p.top >= -0.01 && p.top + p.height <= view.height + 0.01);
      assert.ok(p.left >= -0.01 && p.left + p.width <= column.width + 0.01);
      if (n) assert.ok(p.top >= column.placed[n - 1].top + column.placed[n - 1].height);
    });
  }
  assert.equal(takeColumn([], view, 1, 0), null);
});

test("섞어도 빠지지 않고, 방금 나온 그림은 뒤로 간다", () => {
  const list = ["a", "b", "c", "d"].map((id) => art(id, 148));
  assert.deepEqual(shuffle(list).map((i) => i.id).sort(), ["a", "b", "c", "d"]);
  assert.deepEqual(avoidRepeat(list, new Set(["a", "b"])).map((i) => i.id), ["c", "d", "a", "b"]);
});
