import assert from "node:assert/strict";
import { test } from "node:test";
import { isDate, monthDays, shiftMonth } from "./dates.ts";
import { DOODLE, MAX_COORDS, parseDoodle, strokePath } from "./doodle.ts";
import { diceOf, parseTopic, topicOfMonth, TOPICS } from "./topics.ts";
import { emptyWall } from "./wall-layout.ts";
import { lightSvg, shineAt } from "./wall-look.ts";

test("날짜와 달력", () => {
  assert.ok(isDate("2028-02-29"));
  for (const v of ["2026-02-29", "2026-13-01", "26-1-1", "2026-01-01T00:00", null]) assert.ok(!isDate(v), String(v));
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  const days = monthDays("2026-12"); // 12월 1일은 화요일
  assert.deepEqual([days.indexOf("2026-12-01"), days.filter(Boolean).length], [2, 31]);
});

test("이달의 주제는 한 바퀴 돌 때까지 겹치지 않고, 주사위에는 서로 다른 스무 가지가 있다", () => {
  let month = "2026-01";
  const seen = new Set<number>();
  for (let i = 0; i < TOPICS.length; i++) {
    seen.add(topicOfMonth(month));
    const dice = diceOf(month);
    assert.equal(new Set(dice).size, 20);
    assert.ok(!dice.includes(topicOfMonth(month)) && dice.every((t) => TOPICS[t]));
    assert.deepEqual(dice, diceOf(month));
    month = shiftMonth(month, 1);
  }
  assert.equal(seen.size, TOPICS.length);
  assert.equal(new Set(TOPICS).size, TOPICS.length);
  assert.notDeepEqual(diceOf("2026-01"), diceOf("2026-02"));
  assert.deepEqual([parseTopic("3"), parseTopic("9999"), parseTopic("-1"), parseTopic(undefined)], [3, null, null, null]);
});

test("낙서는 정해진 범위의 좌표만 받는다", () => {
  const ok = [{ c: 0, w: 1, p: [0, 0, DOODLE.width, DOODLE.height] }];
  assert.deepEqual(parseDoodle(ok), ok);
  assert.deepEqual(parseDoodle([{ ...ok[0], extra: "<script>" }]), ok);
  const bad = [[], null, [{ c: 9, w: 0, p: [1, 1] }], [{ c: 0, w: 0, p: [1] }], [{ c: 0, w: 0, p: [1, 999] }], [{ c: 0, w: 0, p: ["1", 2] }], [{ c: 0, w: 0, p: Array(MAX_COORDS + 400).fill(1) }]];
  for (const v of bad) assert.equal(parseDoodle(v), null);
  assert.ok(!/NaN|undefined/.test(strokePath([1, 2]) + strokePath([1, 2, 3, 4]) + strokePath([1, 2, 3, 4, 5, 6])));
});

test("시간대별 조명", () => {
  assert.deepEqual([7, 12, 18, 23, 3].map(shineAt), ["morning", "day", "evening", "night", "night"]);
  const wall = { ...emptyWall("phone"), items: [{ artworkId: "a", x: 1, y: 2, width: 300, rotation: 0, frame: null }] };
  for (const s of ["morning", "day", "evening", "night"] as const) assert.ok(!/NaN|undefined/.test(lightSvg(wall, s, new Map())));
});
