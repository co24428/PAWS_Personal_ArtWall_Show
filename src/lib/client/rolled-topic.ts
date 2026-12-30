import { useSyncExternalStore } from "react";
import { isTopic } from "../topics";

/** 마지막으로 주사위를 굴려 받은 주제. 나중에 그림을 올릴 때 골라 쓸 수 있게 기기에 남긴다. */
const KEY = "paws:rolled-topic";
const listeners = new Set<() => void>();

function read() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved !== null && isTopic(Number(saved)) ? Number(saved) : null;
  } catch {
    return null;
  }
}

export function saveRolledTopic(topic: number) {
  try {
    localStorage.setItem(KEY, String(topic));
  } catch {} // 저장소를 막아 둔 브라우저에서는 기억만 못 할 뿐이다
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};
export const useRolledTopic = () => useSyncExternalStore(subscribe, read, () => null);
