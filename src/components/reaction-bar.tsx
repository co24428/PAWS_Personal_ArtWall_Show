"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import type { ReactionKind, Reactions } from "@/lib/types";

const STATE = { like: "liked", save: "saved", repost: "reposted" } as const;
const COUNT = { like: "likes", repost: "reposts" } as const;

/** 누른 즉시 바뀌고, 저장에 실패하면 되돌린다. refresh면 저장 뒤 서버 화면도 새로 받는다. */
export function ReactionBar({ artworkId, initial, isMine, onChange, refresh }: {
  artworkId: string; initial: Reactions; isMine: boolean; onChange?: (reactions: Reactions) => void; refresh?: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState(false);
  const pending = useRef(new Set<ReactionKind>());

  const update = (next: Reactions) => {
    setValue(next);
    onChange?.(next);
  };

  const toggle = async (kind: ReactionKind) => {
    if (pending.current.has(kind)) return;
    pending.current.add(kind);
    setError(false);
    const before = value;
    const on = !value[STATE[kind]];
    const next = { ...value, [STATE[kind]]: on };
    if (kind !== "save") next[COUNT[kind]] += on ? 1 : -1;
    update(next);
    try {
      const res = await fetch(`/api/artworks/${artworkId}/reactions`, {
        method: "PUT", body: JSON.stringify({ kind, on }), headers: { "content-type": "application/json" },
      });
      if (!res.ok) throw new Error(String(res.status));
      update(await res.json());
      if (refresh) router.refresh();
    } catch {
      update(before);
      setError(true);
    } finally {
      pending.current.delete(kind);
    }
  };

  return (
    <div>
      <div className="flex gap-2.5">
        <Reaction label="좋아요" active={value.liked} count={value.likes} onClick={() => toggle("like")} color="var(--color-like)">
          <path d="M12 20.3 4.6 13a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.4.5.4-.5a4.9 4.9 0 0 1 7 0 4.9 4.9 0 0 1 0 7z" />
        </Reaction>
        {!isMine && (
          <>
            <Reaction label="관심" active={value.saved} onClick={() => toggle("save")} color="var(--color-accent)">
              <path d="M6 4h12v16.5l-6-4.6-6 4.6z" />
            </Reaction>
            <Reaction label="리포스트" active={value.reposted} count={value.reposts} onClick={() => toggle("repost")} color="var(--color-accent)" outline>
              <path d="M4 12V9.5A2.5 2.5 0 0 1 6.5 7H19M16 4l3 3-3 3M20 12v2.5a2.5 2.5 0 0 1-2.5 2.5H5M8 20l-3-3 3-3" />
            </Reaction>
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">저장하지 못했어요. 다시 눌러 주세요.</p>}
    </div>
  );
}

function Reaction({ label, active, count, onClick, color, outline, children }: {
  label: string; active: boolean; count?: number; onClick: () => void; color: string; outline?: boolean; children: ReactNode;
}) {
  return (
    <button
      type="button" aria-pressed={active} aria-label={count === undefined ? label : `${label} ${count}`} onClick={onClick}
      className="press glass flex h-12.5 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-1 text-[0.9375rem] font-semibold whitespace-nowrap" style={active ? { color } : undefined}
    >
      <svg
        viewBox="0 0 24 24" aria-hidden className={`size-5.5 transition-transform duration-500 ease-spring shrink-0 ${active ? "scale-110" : ""}`}
        fill={active && !outline ? "currentColor" : "none"} stroke="currentColor" strokeWidth={active && outline ? 2.3 : 1.9} strokeLinecap="round" strokeLinejoin="round"
      >
        {children}
      </svg>
      {label}{!!count && <span className="tabular-nums">{count}</span>}
    </button>
  );
}
