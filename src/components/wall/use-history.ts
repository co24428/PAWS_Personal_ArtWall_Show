import { useCallback, useRef, useState } from "react";

type State<T> = { past: T[]; present: T; future: T[] };

/** 실행 취소와 다시 실행. 같은 tag로 이어지는 변경(슬라이더 끌기 등)은 한 번으로 묶는다. */
export function useHistory<T>(initial: T) {
  const [state, setState] = useState<State<T>>({ past: [], present: initial, future: [] });
  const last = useRef({ tag: "", at: 0 });

  const commit = useCallback((update: (present: T) => T, tag = "") => {
    const now = Date.now();
    const merge = tag !== "" && tag === last.current.tag && now - last.current.at < 1000;
    last.current = { tag, at: now };
    setState((s) => {
      const present = update(s.present);
      if (present === s.present) return s;
      return { past: merge ? s.past : [...s.past.slice(-99), s.present], present, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    last.current.tag = "";
    setState((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past.at(-1)!, future: [s.present, ...s.future] } : s));
  }, []);

  const redo = useCallback(() => {
    last.current.tag = "";
    setState((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s));
  }, []);

  return { present: state.present, canUndo: state.past.length > 0, canRedo: state.future.length > 0, commit, undo, redo };
}
