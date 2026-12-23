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
