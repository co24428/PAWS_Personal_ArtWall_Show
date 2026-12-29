import assert from "node:assert/strict";
import { test } from "node:test";
import { isInCategory, parseCategory } from "./catalog.ts";
import { isImageSize, parseInfo, parseLibrary, parseWall } from "./parse.ts";
import { parseLink, publicIdError } from "./validation.ts";
import { emptyWall } from "./wall-layout.ts";

const info = {
  title: " 골목 ", description: "", subject: "urban", media: ["pen", "pen", "watercolor"], sizeType: "postcard",
  widthMm: 1, heightMm: 1, isPublic: true, border: { color: "#1d2422", width: 1 },
};
const id = "0b9fd1f2-6a51-4a0c-9d1e-111111111111";

test("그림 정보를 정리하고 정해진 크기는 서버 값을 쓴다", () => {
  const r = parseInfo(info);
  assert.ok("info" in r);
  assert.equal(r.info.title, "골목");
  assert.deepEqual(r.info.media, ["pen", "watercolor"]);
  assert.deepEqual([r.info.widthMm, r.info.heightMm], [100, 148]);
});

test("잘못된 그림 정보는 거절한다", () => {
  for (const bad of [
    { subject: "constructor" }, { media: [] }, { media: ["pen", "x"] }, { sizeType: "custom", widthMm: 0 },
    { border: { color: "red", width: 1 } }, { border: { color: "#000000", width: 50 } }, { title: "가".repeat(61) },
  ]) assert.ok("error" in parseInfo({ ...info, ...bad }), JSON.stringify(bad));
  assert.ok("error" in parseInfo(null));
});

test("이미지 크기", () => {
  assert.ok(isImageSize(2048, 1500));
  for (const [w, h] of [[0, 10], [5000, 10], [4000, 10], [1.5, 2], ["1", 1]]) assert.ok(!isImageSize(w, h));
});

test("아트월 배치 검사", () => {
  const item = { artworkId: id, x: 1, y: 1, width: 100, rotation: 0 };
  assert.ok(parseWall({ ...emptyWall("web"), items: [item] }));
  for (const bad of [{ items: [item, item] }, { items: [{ ...item, x: NaN }] }, { items: [{ ...item, artworkId: "x" }] }, { width: 10 }, { mode: "x" }, { background: "url(x)" }])
    assert.equal(parseWall({ ...emptyWall("web"), items: [], ...bad }), null, JSON.stringify(bad));
});

test("프로필 링크는 http(s)만 허용한다", () => {
  assert.deepEqual(parseLink("instagram.com/paws"), { link: "https://instagram.com/paws" });
  assert.deepEqual(parseLink(""), { link: "" });
  for (const bad of ["javascript://a.com/%0aalert(1)", "javascript:alert(1)", "data:text/html,x", "그냥 글자"]) assert.ok("error" in parseLink(bad), bad);
});

test("공개 ID 형식", () => {
  assert.equal(publicIdError("my_art1"), undefined);
  for (const bad of ["ab", "한글아이디", "a-b-c", "a".repeat(21)]) assert.ok(publicIdError(bad));
});

test("라이브러리 검사", () => {
  const base = { title: " 펜 ", category: { group: "medium", value: "pen" }, isPublic: true, artworkIds: [id] };
  const r = parseLibrary(base);
  assert.ok("library" in r && r.library.title === "펜");
  assert.ok("library" in parseLibrary({ ...base, category: null }));
  for (const bad of [{ title: " " }, { title: "가".repeat(41) }, { artworkIds: [] }, { artworkIds: ["x"] }, { category: { group: "subject", value: "pen" } }, { category: "pen" }])
    assert.ok("error" in parseLibrary({ ...base, ...bad }), JSON.stringify(bad));
});

test("카테고리에 맞는 그림만 고른다", () => {
  const art = { subject: "urban", media: ["pen", "watercolor"], sizeType: null } as const;
  const matches = (group: string, value: string) => isInCategory({ ...art, media: [...art.media] }, parseCategory(group, value)!);
  assert.ok(matches("subject", "urban") && matches("medium", "watercolor"));
  assert.ok(!matches("subject", "person") && !matches("medium", "pencil") && !matches("size", "a5"));
});
