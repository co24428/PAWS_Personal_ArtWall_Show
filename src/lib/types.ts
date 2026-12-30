import type { Categories, Medium, SizeType, Subject } from "./catalog";

/** 이름과 프로필 사진을 보여 주는 데 필요한 값. avatar는 사진 버전이며 없으면 null. */
export type Person = { publicId: string; nickname: string; avatar: string | null };

/** 그림에 붙이는 사진. 참고한 레퍼런스나 그리는 과정에 쓴다. */
export type ArtRef = { id: string; width: number; height: number };

export type Border = { color: string; width: number };

export type Artwork = {
  id: string;
  title: string;
  description: string;
  subjects: Subject[];
  media: Medium[];
  sizeType: SizeType | null;
  widthMm: number | null;
  heightMm: number | null;
  isPublic: boolean;
  /** 레퍼런스를 나만 볼지 */
  refsPrivate: boolean;
  /** 다시 편집할 때마다 바뀌는 이미지 버전 */
  rev: string | null;
  imgWidth: number;
  imgHeight: number;
  border: Border;
  /** 그린 날 "2026-12-30" */
  drawnOn: string;
  /** 주제 번호(topics.ts) */
  topic: number | null;
  createdAt: string;
  owner: Person;
};

/** 목록과 아트월에 필요한 만큼만 */
export type ArtworkThumb = Pick<Artwork, "id" | "title" | "isPublic" | "rev" | "imgWidth" | "imgHeight" | "border">;

export type ArtworkPage = { items: ArtworkThumb[]; nextCursor: string | null };

/** 저장 후에도 수정할 수 있는 값 */
export type ArtworkInfo = Pick<
  Artwork,
  "title" | "description" | "subjects" | "media" | "sizeType" | "widthMm" | "heightMm" | "isPublic" | "refsPrivate" | "border" | "drawnOn" | "topic"
>;

/** 달력에 놓는 그림 */
export type DayArtwork = ArtworkThumb & Pick<Artwork, "drawnOn">;

export type MaterialId = "paint" | "stripe" | "floral" | "brick" | "concrete";
/** auto는 보는 사람의 시계를 따른다. */
export type LightId = "none" | "auto" | "morning" | "day" | "evening" | "night";

/** 낙서의 선 하나. c 색 번호, w 굵기 번호, p는 x, y를 번갈아 적은 좌표 */
export type Doodle = { c: number; w: number; p: number[] }[];
/** 방명록 한 칸. body와 doodle 중 하나만 있다. */
export type GuestEntry = { id: string; body: string | null; doodle: Doodle | null; createdAt: string; person: Person; canDelete: boolean };

export type FrameId = "baroque" | "walnut" | "nacre" | "scroll" | "deco" | "oak" | "aluminium" | "acrylic" | "wave";

/** x, y는 액자까지 포함한 중심, width는 액자를 뺀 그림의 폭 */
export type WallItem = { artworkId: string; x: number; y: number; width: number; rotation: number; frame: FrameId | null };

export type Wall = {
  title: string;
  isPublic: boolean;
  width: number;
  height: number;
  background: string;
  material: MaterialId;
  light: LightId;
  mode: "grid" | "free";
  gridCols: number;
  gridMargin: number;
  /** 배열 순서가 레이어 순서. 뒤에 있을수록 위에 보인다. */
  items: WallItem[];
};

/** 고르기 화면에서 카테고리로 거를 수 있는 내 그림 */
export type MyArtwork = ArtworkThumb & Pick<Artwork, "subjects" | "media" | "sizeType">;

type LibraryBase = { id: string; title: string; isPublic: boolean; /** 모두 비어 있으면 자유 */ categories: Categories };
export type LibraryCard = LibraryBase & { count: number; covers: ArtworkThumb[] };
export type Library = LibraryBase & { owner: Artwork["owner"]; isMine: boolean; artworks: ArtworkThumb[] };
export type LibraryInput = Pick<LibraryBase, "title" | "isPublic" | "categories"> & { artworkIds: string[] };

/** 전시 하나. isPublic은 라이브러리의 공개 여부까지 합친 값이고, library가 null이면 모든 그림에서 고른 전시다. */
export type Exhibition = {
  id: string; title: string; isPublic: boolean; isMine: boolean;
  library: { id: string; title: string } | null; wall: Wall; artworks: ArtworkThumb[];
};
export type ExhibitionPage = Exhibition & { owner: Person };

export type ReactionKind = "like" | "save" | "repost";
export type Reactions = { likes: number; reposts: number; liked: boolean; saved: boolean; reposted: boolean };

/** 홈에 흐르는 그림. longMm은 등록한 실제 크기의 긴 변. */
export type StreamItem = ArtworkThumb & Pick<Artwork, "subjects" | "media" | "sizeType" | "widthMm" | "heightMm" | "topic"> & { owner: Person; createdAt: string; longMm: number | null; isMine: boolean; reactions: Reactions; refs: ArtRef[]; refsPrivate: boolean; steps: ArtRef[] };
/** complete면 조건에 맞는 그림이 이 묶음에 모두 들어 있다. */
export type StreamBatch = { items: StreamItem[]; complete: boolean };
