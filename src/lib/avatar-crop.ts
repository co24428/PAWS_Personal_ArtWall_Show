/** 사진에서 정사각형으로 잘라 낼 곳. x, y는 중심의 사진 픽셀 좌표. */
export type AvatarCrop = { x: number; y: number; zoom: number };
type Size = { width: number; height: number };

export const MAX_ZOOM = 5;
export const cropSide = ({ width, height }: Size, zoom: number) => Math.min(width, height) / zoom;

/** 잘라 낼 곳이 사진 밖으로 나가지 않게 한다. */
export function clampCrop(crop: AvatarCrop, size: Size): AvatarCrop {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, crop.zoom));
  const half = cropSide(size, zoom) / 2;
  const clamp = (v: number, total: number) => Math.min(total - half, Math.max(half, v));
  return { zoom, x: clamp(crop.x, size.width), y: clamp(crop.y, size.height) };
}
