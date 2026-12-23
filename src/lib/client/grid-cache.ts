import type { ArtworkPage } from "../types";

/** 그림을 보고 돌아왔을 때 이어서 불러온 목록과 스크롤 위치를 되살린다. */
const cache = new Map<string, { firstId?: string; more: ArtworkPage }>();

export const saveGrid = (query: string, firstId: string | undefined, more: ArtworkPage) => cache.set(query, { firstId, more });

/** 그 사이 새 그림이 올라왔다면 처음부터 다시 불러온다. */
export const loadGrid = (query: string, firstId: string | undefined) => {
  const hit = cache.get(query);
  return hit && hit.firstId === firstId ? hit.more : null;
};

/** 그림을 고치거나 지웠을 때, 다른 코드로 입장할 때 비운다. */
export const clearGrids = () => cache.clear();
