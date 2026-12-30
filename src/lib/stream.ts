import type { StreamItem } from "./types.ts";

/** 화면 높이가 나타내는 실제 길이(mm). A3의 긴 변(420)이 거의 꽉 찬다. */
const STAGE_MM = 440;
const [MIN_MM, MAX_MM, DEFAULT_MM] = [74, 420, 148]; // 크기를 안 적은 그림은 엽서로 본다
const MAX_STACK = 3;

export type View = { width: number; height: number };
export type Placed = { key: string; item: StreamItem; left: number; top: number; width: number; height: number };
export type Column = { key: number; x: number; width: number; placed: Placed[] };

/** 등록한 실제 크기에 비례한 화면 크기. 방향과 비율은 이미지에서 가져온다. */
export function sizeOf({ longMm, imgWidth, imgHeight }: Pick<StreamItem, "longMm" | "imgWidth" | "imgHeight">, view: View) {
  const long = (Math.min(MAX_MM, Math.max(MIN_MM, longMm ?? DEFAULT_MM)) / STAGE_MM) * view.height;
  const ratio = imgHeight / imgWidth;
  const width = Math.min(ratio > 1 ? long / ratio : long, view.width * 0.92);
  return { width, height: width * ratio };
}

export const gapOf = (view: View) => Math.max(14, view.height * 0.045);

/** 앞에서부터 한 줄(세로)에 들어가는 만큼 쌓는다. 작은 그림은 위아래로 겹쳐 걸고, 남는 공간은 무작위로 나눈다. */
export function takeColumn(queue: readonly StreamItem[], view: View, key: number, x: number, random = Math.random): Column | null {
  if (!queue.length) return null;
  const gap = gapOf(view);
  const sizes = [];
  let total = 0;
  for (const item of queue.slice(0, MAX_STACK)) {
    const size = sizeOf(item, view);
    const next = total + (sizes.length ? gap : 0) + size.height;
    if (sizes.length && next > view.height * 0.97) break;
    sizes.push({ item, ...size });
    total = next;
  }
  const width = Math.max(...sizes.map((s) => s.width));
  let top = Math.max(0, view.height - total) * (0.2 + random() * 0.6);
  const placed = sizes.map((s, i) => {
    const at = { key: `${key}-${i}`, item: s.item, left: (width - s.width) * random(), top, width: s.width, height: s.height };
    top += s.height + gap;
    return at;
  });
  return { key, x, width, placed };
}

export function shuffle<T>(list: readonly T[], random = Math.random): T[] {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** 묶음이 이어지는 곳에서 방금 나온 그림이 바로 또 나오지 않게 뒤로 미룬다. */
export function avoidRepeat(batch: readonly StreamItem[], recent: ReadonlySet<string>): StreamItem[] {
  const fresh = batch.filter((i) => !recent.has(i.id));
  return [...fresh, ...batch.filter((i) => recent.has(i.id))];
}
