import type { FrameId } from "./types.ts";

/** 원본 이미지(1200px)에서 모서리 한 변의 길이. 가운데 480px는 변을 따라 되풀이된다. */
export const SOURCE = 1200;
const CORNER = 360;

type Frame = { name: string; /** 바깥에서 그림까지의 두께(위·오른쪽·아래·왼쪽, 원본 px) */ inset: readonly [number, number, number, number]; /** 벽이 비치는 액자 */ clear?: boolean; /** 바깥 모양이 네모가 아닌 액자 */ curvy?: boolean };
const even = (v: number) => [v, v, v, v] as const;

export const FRAMES: Record<FrameId, Frame> = {
  baroque: { name: "바로크 금박", inset: even(218) },
  walnut: { name: "월넛 클래식", inset: even(164) },
  nacre: { name: "나전칠기", inset: even(186) },
  scroll: { name: "비단 족자", inset: [234, 134, 242, 134] },
  deco: { name: "아르데코", inset: even(152) },
  oak: { name: "오크 띄움", inset: even(82) },
  aluminium: { name: "블랙 알루미늄", inset: even(172) },
  acrylic: { name: "투명 아크릴", inset: even(130), clear: true },
  wave: { name: "웨이브 튜브", inset: even(64), curvy: true },
};
export const FRAME_IDS = Object.keys(FRAMES) as FrameId[];
export const isFrame = (v: unknown): v is FrameId => typeof v === "string" && Object.hasOwn(FRAMES, v);

/** 작은 이미지는 목록과 고르기 화면에 쓴다. */
export const frameSrc = (id: FrameId, small?: boolean) => `/frames/${id}${small ? "-s" : ""}.webp`;

export type FrameBox = { width: number; height: number; top: number; left: number; corner: number };

/** 그림에 액자를 둘렀을 때의 바깥 크기, 그림이 놓이는 자리, 모서리 크기. 두께는 그림의 긴 변을 따라간다. */
export function frameBox(frame: FrameId | null, width: number, height: number): FrameBox {
  if (!frame) return { width, height, top: 0, left: 0, corner: 0 };
  // 아주 길쭉한 그림에서 마주 보는 모서리가 겹치지 않게 제한한다
  const corner = Math.min(Math.max(width, height), Math.min(width, height) * 2) * 0.26;
  const [top, right, bottom, left] = FRAMES[frame].inset.map((v) => (v * corner) / CORNER);
  return { width: width + left + right, height: height + top + bottom, top, left, corner };
}

/** 원본에서 잘라 낼 네모(sx~sh)와 그릴 자리(x~h) */
export type FramePiece = Record<"sx" | "sy" | "sw" | "sh" | "x" | "y" | "w" | "h", number>;

/** 액자 이미지를 네 모서리와 네 변으로 나눈다. 변의 무늬는 길이에 맞는 횟수로 되풀이한다. */
export function framePieces(frame: FrameId, { width, height, corner }: FrameBox): FramePiece[] {
  const middle = SOURCE - CORNER * 2;
  const far = SOURCE - CORNER;
  const [right, bottom] = [width - corner, height - corner];
  // 불투명한 액자는 원본에서 조금 더 넓게 잘라 옆 조각과 겹친다. 무늬는 이어지고 이음매로 벽이 비치지 않는다.
  const lap = FRAMES[frame].clear ? 0 : corner * 0.03;
  const pieces: FramePiece[] = [];
  const repeat = (length: number, add: (at: number, size: number, from: number, length: number) => void) => {
    const space = Math.max(1e-6, length - corner * 2);
    const count = Math.max(1, Math.round((space * CORNER) / (middle * corner)));
    const extra = (lap * middle * count) / space;
    for (let i = 0; i < count; i++) add(corner + (space * i) / count - lap, space / count + lap * 2, CORNER - extra, middle + extra * 2);
  };
  repeat(width, (x, w, sx, sw) => {
    for (const [sy, y] of [[0, 0], [far, bottom]]) pieces.push({ sx, sy, sw, sh: CORNER, x, y, w, h: corner });
  });
  repeat(height, (y, h, sy, sh) => {
    for (const [sx, x] of [[0, 0], [far, right]]) pieces.push({ sx, sy, sw: CORNER, sh, x, y, w: corner, h });
  });
  for (const [sx, x] of [[0, 0], [far, right]]) for (const [sy, y] of [[0, 0], [far, bottom]]) {
    pieces.push({ sx, sy, sw: CORNER, sh: CORNER, x, y, w: corner, h: corner });
  }
  return pieces;
}
