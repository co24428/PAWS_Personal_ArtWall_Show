"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { createWall } from "@/app/actions";
import { emptyWall } from "@/lib/wall-layout";

/** 누르면 화면에 맞는 크기의 빈 벽을 만들고 바로 편집기를 연다. libraryId가 null이면 모든 그림에서 고르는 전시. */
export function CreateWallButton({ libraryId, title, children, ...props }: { libraryId: string | null; title?: string } & ComponentProps<"button">) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const create = async () => {
    setBusy(true);
    setFailed(false);
    const wall = emptyWall(matchMedia("(min-width: 48rem)").matches ? "web" : "phone");
    const result = await createWall(libraryId, { ...wall, title: title ?? wall.title }).catch(() => null);
    if (result && "id" in result) return router.push(`/wall/${result.id}/edit`, { transitionTypes: ["up"] });
    setFailed(true);
    setBusy(false);
  };
  return (
    <>
      <button {...props} onClick={create} disabled={busy}>{children}</button>
      {failed && <p role="alert" className="mt-2 text-center text-sm text-danger">전시를 만들지 못했어요. 다시 눌러 주세요.</p>}
    </>
  );
}
