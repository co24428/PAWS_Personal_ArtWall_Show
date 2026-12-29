export const SUBJECTS = {
  person: "인물", animal: "동물", landscape: "풍경", urban: "어반드로잉", still: "정물",
  plant: "식물", illustration: "일러스트", character: "캐릭터", abstract: "추상", etc: "기타",
} as const;

export const MEDIA = {
  pencil: "연필", pen: "펜", fountain: "만년필", marker: "마카", colored: "색연필", watercolor: "수채",
  acrylic: "아크릴", gouache: "과슈", pastel: "오일파스텔", digital: "디지털", etc: "기타",
} as const;

export const SIZES = {
  mini: { label: "미니", mm: [74, 105] },
  postcard: { label: "엽서", mm: [100, 148] },
  a5: { label: "중간 노트", mm: [148, 210] },
  a4: { label: "큰 노트", mm: [210, 297] },
  a3: { label: "대형", mm: [297, 420] },
  custom: { label: "직접 입력", mm: null },
} as const;

export type Subject = keyof typeof SUBJECTS;
export type Medium = keyof typeof MEDIA;
export type SizeType = keyof typeof SIZES;

export const isSubject = (v: unknown): v is Subject => typeof v === "string" && Object.hasOwn(SUBJECTS, v);
export const isMedium = (v: unknown): v is Medium => typeof v === "string" && Object.hasOwn(MEDIA, v);
export const isSize = (v: unknown): v is SizeType => typeof v === "string" && Object.hasOwn(SIZES, v);

export const entries = <K extends string, V>(o: Readonly<Record<K, V>>) => Object.entries(o) as [K, V][];

export const CATEGORY_GROUPS = [
  { key: "subjects", param: "subject", label: "대상", options: entries(SUBJECTS) },
  { key: "media", param: "medium", label: "재료", options: entries(MEDIA) },
  { key: "sizes", param: "size", label: "크기", options: entries(SIZES).map(([k, v]) => [k, v.label] as const) },
] as const;

/** 카테고리 조건. 같은 분류 안에서는 "또는", 다른 분류끼리는 "그리고". 비어 있는 분류는 따지지 않는다. */
export type Categories = { subjects: Subject[]; media: Medium[]; sizes: SizeType[] };
export const NO_CATEGORIES: Categories = { subjects: [], media: [], sizes: [] };

export const hasCategories = ({ subjects, media, sizes }: Categories) => subjects.length + media.length + sizes.length > 0;

/** 아는 값만 남기고 중복을 없앤다. */
export const cleanCategories = (raw: { subjects?: unknown; media?: unknown; sizes?: unknown }): Categories => {
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? [...new Set(v)] : []);
  return { subjects: list(raw.subjects).filter(isSubject), media: list(raw.media).filter(isMedium), sizes: list(raw.sizes).filter(isSize) };
};

/** 예: "인물, 풍경 · 펜" */
export const categoriesName = ({ subjects, media, sizes }: Categories) =>
  [subjects.map((v) => SUBJECTS[v]), media.map((v) => MEDIA[v]), sizes.map((v) => SIZES[v].label)]
    .filter((names) => names.length).map((names) => names.join(", ")).join(" · ");

type Categorized = { subjects: Subject[]; media: Medium[]; sizeType: SizeType | null };

export const matchesCategories = (artwork: Categorized, { subjects, media, sizes }: Categories) =>
  (!subjects.length || subjects.some((v) => artwork.subjects.includes(v))) &&
  (!media.length || media.some((v) => artwork.media.includes(v))) &&
  (!sizes.length || (artwork.sizeType !== null && sizes.includes(artwork.sizeType)));
