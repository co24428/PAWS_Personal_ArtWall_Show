import { useCallback, useEffect, useRef, useState } from "react";
import type { Wall } from "@/lib/types";

export type SaveStatus = "saved" | "saving" | "error";

/** 바뀐 뒤 잠시 기다렸다가 저장한다. 저장은 한 번에 하나씩만 보내 순서가 뒤바뀌지 않게 한다. */
export function useAutosave(id: string, wall: Wall) {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const latest = useRef(wall);
  const saved = useRef(wall);
  const running = useRef<Promise<boolean> | null>(null);

  const flush = useCallback((): Promise<boolean> => {
    if (running.current) return running.current;
    const run = async () => {
      while (latest.current !== saved.current) {
        const target = latest.current;
        setStatus("saving");
        try {
          const res = await fetch(`/api/walls/${id}`, {
            method: "PUT", body: JSON.stringify(target), headers: { "content-type": "application/json" },
          });
          if (!res.ok) throw new Error(String(res.status));
          saved.current = target;
        } catch {
          setStatus("error");
          return false;
        }
      }
      setStatus("saved");
      return true;
    };
    running.current = run().finally(() => { running.current = null; });
    return running.current;
  }, [id]);

  useEffect(() => {
    latest.current = wall;
    if (wall === saved.current) return;
    const timer = setTimeout(flush, 700);
    return () => clearTimeout(timer);
  }, [wall, flush]);

  // 탭을 닫거나 다른 앱으로 넘어가면 기다리지 않고 보낸다
  useEffect(() => {
    const send = () => {
      if (latest.current === saved.current) return;
      fetch(`/api/walls/${id}`, {
        method: "PUT", body: JSON.stringify(latest.current), headers: { "content-type": "application/json" }, keepalive: true,
      }).catch(() => {});
    };
    window.addEventListener("pagehide", send);
    return () => {
      window.removeEventListener("pagehide", send);
      send();
    };
  }, [id]);

  return { status, flush };
}
