import { isMedium, isSize, isSubject, NO_CATEGORIES, cleanCategories, SIZES } from "./catalog.ts";
import { isDate, today } from "./dates.ts";
import { isFrame } from "./frames.ts";
import { isTopic } from "./topics.ts";
import { toLight, toMaterial } from "./wall-look.ts";
import type { ArtRef, ArtworkInfo, Border, LibraryInput, Wall, WallItem } from "./types.ts";

// 브라우저가 보낸 값을 서버에서 검사한다. 형식이 틀리면 null 또는 오류 문구를 돌려준다.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const COLOR = /^#[0-9a-f]{6}$/;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const inRange = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const isInt = (v: unknown, min: number, max: number): v is number => inRange(v, min, max) && Number.isInteger(v);
const text = (v: unknown) => (typeof v === "string" ? v.normalize("NFC").replace(/\r\n/g, "\n").trim() : "");

export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

export function parseInfo(v: unknown): { info: ArtworkInfo } | { error: string } {
  if (!isRecord(v)) return { error: "잘못된 요청이에요." };
  const title = text(v.title);
  const description = text(v.description);
  if ([...title].length > 60) return { error: "제목은 60자까지 쓸 수 있어요." };
  if ([...description].length > 1000) return { error: "설명은 1000자까지 쓸 수 있어요." };
  if (!Array.isArray(v.subjects) || !v.subjects.length || !v.subjects.every(isSubject)) return { error: "대상을 하나 이상 골라 주세요." };
  if (!Array.isArray(v.media) || !v.media.length || !v.media.every(isMedium)) return { error: "재료를 하나 이상 골라 주세요." };
  if (v.sizeType !== null && !isSize(v.sizeType)) return { error: "크기를 다시 골라 주세요." };

  let widthMm: number | null = null;
  let heightMm: number | null = null;
  if (v.sizeType === "custom") {
    if (!isInt(v.widthMm, 1, 10000) || !isInt(v.heightMm, 1, 10000)) return { error: "가로와 세로를 mm 단위 숫자로 입력해 주세요." };
    widthMm = v.widthMm;
    heightMm = v.heightMm;
  } else if (v.sizeType) {
    [widthMm, heightMm] = SIZES[v.sizeType].mm;
  }

  // 새 버전이 나오기 전에 열어 둔 화면은 그린 날을 보내지 않는다
  const drawnOn = v.drawnOn ?? today();
  if (!isDate(drawnOn) || drawnOn > today()) return { error: "그린 날을 다시 골라 주세요." };
  const border = parseBorder(v.border);
  if (!border) return { error: "테두리 값을 확인해 주세요." };
  return {
    info: {
      title, description, subjects: [...new Set(v.subjects)], media: [...new Set(v.media)], sizeType: v.sizeType,
      widthMm, heightMm, isPublic: v.isPublic !== false, refsPrivate: v.refsPrivate === true, border, drawnOn, topic: isTopic(v.topic) ? v.topic : null,
    },
  };
}

export const parseBorder = (v: unknown): Border | null =>
  isRecord(v) && typeof v.color === "string" && COLOR.test(v.color) && inRange(v.width, 0, 10) ? { color: v.color, width: v.width } : null;

/** 순서대로 최대 8장. 형식이 틀리면 null. */
export function parseRefs(v: unknown): ArtRef[] | null {
  if (!Array.isArray(v) || v.length > 8) return null;
  const refs: ArtRef[] = [];
  for (const r of v) {
    if (!isRecord(r) || !isUuid(r.id) || !isImageSize(r.width, r.height) || refs.some((o) => o.id === r.id)) return null;
    refs.push({ id: r.id, width: r.width as number, height: r.height as number });
  }
  return refs;
}

/** 극단적인 비율이 다른 사람의 화면을 깨뜨리지 않게 막는다. */
export function isImageSize(w: unknown, h: unknown) {
  return isInt(w, 1, 4096) && isInt(h, 1, 4096) && Math.max(w / h, h / w) <= 20;
}

export function parseWall(v: unknown): Wall | null {
  if (!isRecord(v) || !Array.isArray(v.items) || v.items.length > 300) return null;
  const { width, height, background, mode, gridCols, gridMargin } = v;
  if (!isInt(width, 500, 10000) || !isInt(height, 500, 10000)) return null;
  if (typeof background !== "string" || !COLOR.test(background)) return null;
  if (mode !== "grid" && mode !== "free") return null;
  if (!isInt(gridCols, 1, 20) || !isInt(gridMargin, 0, 400)) return null;

  const title = text(v.title);
  if (!title || [...title].length > 40) return null;

  const items: WallItem[] = [];
  const seen = new Set<string>();
  for (const item of v.items) {
    if (!isRecord(item) || !isUuid(item.artworkId) || seen.has(item.artworkId)) return null;
    if (!inRange(item.x, -20000, 20000) || !inRange(item.y, -20000, 20000)) return null;
    if (!inRange(item.width, 1, 20000) || !inRange(item.rotation, -3600, 3600)) return null;
    seen.add(item.artworkId);
    items.push({ artworkId: item.artworkId, x: item.x, y: item.y, width: item.width, rotation: item.rotation, frame: isFrame(item.frame) ? item.frame : null });
  }
  return { title, isPublic: v.isPublic !== false, width, height, background, material: toMaterial(v.material), light: toLight(v.light), mode, gridCols, gridMargin, items };
}

export function parseLibrary(v: unknown): { library: LibraryInput } | { error: string } {
  if (!isRecord(v)) return { error: "잘못된 요청이에요." };
  const title = text(v.title);
  if (!title) return { error: "이름을 입력해 주세요." };
  if ([...title].length > 40) return { error: "이름은 40자까지 쓸 수 있어요." };
  const categories = isRecord(v.categories) ? cleanCategories(v.categories) : NO_CATEGORIES;
  if (!Array.isArray(v.artworkIds) || v.artworkIds.length > 5000 || !v.artworkIds.every(isUuid)) return { error: "잘못된 요청이에요." };
  if (!v.artworkIds.length) return { error: "그림을 한 장 이상 골라 주세요." };
  return { library: { title, categories, isPublic: v.isPublic !== false, artworkIds: v.artworkIds } };
}
