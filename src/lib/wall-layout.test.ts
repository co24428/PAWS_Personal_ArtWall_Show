import assert from "node:assert/strict";
import { test } from "node:test";
import { FRAME_IDS, frameBox } from "./frames.ts";
import type { Wall } from "./types.ts";
import {
  addItem, alignToGrid, changeSettings, dropItem, emptyWall, gridOf, isAligned, isInside, moveInside, moveLayer, PRESETS, setFrame,
} from "./wall-layout.ts";

const ratios = new Map([["a", 1.48], ["b", 0.67], ["c", 1], ["d", 2]]);
const hang = (wall: Wall, ids: string) => [...ids].reduce((w, id) => addItem(w, id, ratios)!, wall);
const ids = (w: Wall) => w.items.map((i) => i.artworkId).join("");
const get = (w: Wall, id: string) => w.items.find((i) => i.artworkId === id)!;

test("격자 칸은 어떤 설정에서도 벽 안에 있다", () => {
  for (const { width, height } of [...Object.values(PRESETS), { width: 500, height: 10000 }, { width: 10000, height: 500 }])
    for (const gridCols of [1, 2, 7, 20]) for (const gridMargin of [0, 40, 400]) {
      const grid = gridOf({ ...emptyWall("web"), width, height, gridCols, gridMargin });
      assert.ok(grid.cell > 0, `${width}x${height} ${gridCols}열 마진 ${gridMargin}`);
      for (const i of [0, grid.count - 1]) {
        const c = grid.center(i);
        assert.ok(c.x - grid.cell / 2 >= -1 && c.x + grid.cell / 2 <= width + 1);
        assert.ok(c.y - grid.cell / 2 >= -1 && c.y + grid.cell / 2 <= height + 1);
        assert.equal(grid.nearest(c), i);
      }
    }
});

test("추가하면 빈칸에 순서대로 붙고 같은 그림은 한 번만 걸린다", () => {
  const wall = hang(emptyWall("phone"), "abca");
  assert.equal(ids(wall), "abc");
  assert.ok(isAligned(wall, ratios));
  assert.deepEqual(wall.items.map((i) => gridOf(wall).nearest(i)), [0, 1, 2]);
});

test("격자가 가득 차면 추가하지 않는다", () => {
  const wall = hang({ ...emptyWall("web"), gridCols: 1 }, "a");
  assert.equal(addItem(wall, "b", ratios), null);
});

test("다른 그림이 있는 칸에 놓으면 자리를 바꾼다", () => {
  const wall = hang(emptyWall("web"), "abc");
  const grid = gridOf(wall);
  const next = dropItem(wall, "a", grid.center(2), ratios);
  assert.deepEqual(["a", "b", "c"].map((id) => grid.nearest(get(next, id))), [2, 1, 0]);
  assert.ok(isAligned(next, ratios));
});

test("자유 배치는 격자 모드로 바꿔도 유지되고, 정렬할 때만 바뀐다", () => {
  let wall: Wall = { ...hang(emptyWall("web"), "abc"), mode: "free" };
  wall = dropItem(wall, "a", { x: 1000, y: 700 }, ratios);
  const grid: Wall = { ...wall, mode: "grid" };
  assert.deepEqual(changeSettings(grid, { gridCols: 6 }, ratios).items, wall.items);
  assert.ok(isAligned(alignToGrid(grid, ratios), ratios));
});

test("칸보다 그림이 많으면 열을 늘려 정렬한다", () => {
  const wall = { ...hang(emptyWall("web"), "abcd"), gridCols: 1 };
  const next = alignToGrid(wall, ratios);
  assert.ok(gridOf(next).count >= 4);
  const grid = gridOf(next);
  assert.equal(new Set(next.items.map((i) => grid.nearest(i))).size, 4);
});

test("격자 설정이나 벽 크기를 바꾸면 정렬된 배치는 겹치지 않게 다시 맞춰진다", () => {
  const wall = hang(emptyWall("web"), "abcd");
  for (const change of [{ gridCols: 2 }, { gridMargin: 200 }, { width: 700, height: 700 }, { width: 1080, height: 1920 }]) {
    const next = changeSettings(wall, change, ratios);
    const grid = gridOf(next);
    assert.ok(isAligned(next, ratios), JSON.stringify(change));
    assert.equal(new Set(next.items.map((i) => grid.nearest(i))).size, 4);
    assert.equal(ids(next), "abcd", "레이어 순서는 그대로");
  }
});

test("벽을 줄이면 자유 배치 그림이 안으로 들어온다", () => {
  let wall: Wall = { ...hang(emptyWall("large"), "ad"), mode: "free" };
  wall = dropItem(wall, "d", { x: 3900, y: 1900 }, ratios);
  wall = { ...wall, items: wall.items.map((i) => ({ ...i, rotation: 30, width: 900 })) };
  const next = changeSettings(wall, { width: 800, height: 600 }, ratios);
  for (const item of next.items) assert.ok(isInside(item, next, ratios.get(item.artworkId)!));
  const again = moveInside(next.items[0], next, ratios.get("a")!);
  assert.ok(Math.abs(again.x - next.items[0].x) < 0.01);
});

test("레이어 순서", () => {
  const wall = hang(emptyWall("web"), "abcd");
  assert.equal(ids(moveLayer(wall, "a", "front")), "bcda");
  assert.equal(ids(moveLayer(wall, "a", "forward")), "bacd");
  assert.equal(ids(moveLayer(wall, "d", "backward")), "abdc");
  assert.equal(ids(moveLayer(wall, "d", "back")), "dabc");
  assert.equal(moveLayer(wall, "d", "front"), wall);
});

test("액자는 칸에 맞춘 그림을 칸 안으로 줄이고, 빼면 원래대로 돌린다", () => {
  const wall = hang(emptyWall("phone"), "abcd");
  const { cell } = gridOf(wall);
  for (const frame of FRAME_IDS) {
    const framed = setFrame(wall, null, frame, ratios);
    assert.ok(isAligned(framed, ratios), frame);
    for (const item of framed.items) {
      const box = frameBox(frame, item.width, item.width * ratios.get(item.artworkId)!);
      assert.ok(Math.abs(Math.max(box.width, box.height) - cell) < 0.01);
    }
    assert.deepEqual(setFrame(framed, null, null, ratios), wall);
  }
  const one = setFrame(wall, "b", "oak", ratios);
  assert.deepEqual(one.items.map((i) => i.frame), [null, "oak", null, null]);
  assert.equal(setFrame(one, "b", "oak", ratios), one);
  const free = setFrame({ ...wall, mode: "free" }, "a", "walnut", ratios);
  assert.equal(get(free, "a").width, get(wall, "a").width, "자유 모드에서는 그림 크기 유지");
});

test("길쭉한 그림에서도 액자 모서리가 겹치지 않는다", () => {
  for (const frame of FRAME_IDS) for (const ratio of [0.05, 0.5, 1, 1.48, 3, 20]) {
    const box = frameBox(frame, 100, 100 * ratio);
    assert.ok(box.corner * 2 <= Math.min(box.width, box.height) + 0.01, `${frame} ${ratio}`);
  }
});
