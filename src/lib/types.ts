import type { Medium, SizeType, Subject } from "./catalog";

export type Border = { color: string; width: number };

export type Artwork = {
  id: string;
  title: string;
  description: string;
  subject: Subject;
  media: Medium[];
  sizeType: SizeType | null;
  widthMm: number | null;
  heightMm: number | null;
  isPublic: boolean;
  imgWidth: number;
  imgHeight: number;
  border: Border;
  createdAt: string;
  owner: { publicId: string; nickname: string };
};

/** 목록과 아트월에 필요한 만큼만 */
export type ArtworkThumb = Pick<Artwork, "id" | "title" | "isPublic" | "imgWidth" | "imgHeight" | "border">;

export type ArtworkPage = { items: ArtworkThumb[]; nextCursor: string | null };

/** 저장 후에도 수정할 수 있는 값 */
export type ArtworkInfo = Pick<
  Artwork,
  "title" | "description" | "subject" | "media" | "sizeType" | "widthMm" | "heightMm" | "isPublic" | "border"
>;

export type WallItem = { artworkId: string; x: number; y: number; width: number; rotation: number };

export type Wall = {
  width: number;
  height: number;
  background: string;
  mode: "grid" | "free";
  gridCols: number;
  gridMargin: number;
  /** 배열 순서가 레이어 순서. 뒤에 있을수록 위에 보인다. */
  items: WallItem[];
};
