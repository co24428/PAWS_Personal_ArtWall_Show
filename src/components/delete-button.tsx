"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { clearGrids } from "@/lib/client/grid-cache";
import { ConfirmDialog } from "./confirm-dialog";

/** 메뉴의 삭제 항목. 삭제 확인을 받고, 끝나면 backTo로 돌아간다. */
export function DeleteButton({ action, title, body, backTo }: {
  action: () => Promise<{ error?: string }>; title: string; body: string; backTo: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const remove = async () => {
    setBusy(true);
    const result = await action().catch(() => ({ error: "삭제하지 못했어요. 다시 시도해 주세요." }));
    if (!result.error) {
      clearGrids();
      return router.replace(backTo, { transitionTypes: ["pop"] });
    }
    setError(result.error);
    setBusy(false);
  };
  return (
    <>
      <button className="menu-item text-danger" onClick={() => { setError(undefined); setOpen(true); }}>삭제</button>
      <ConfirmDialog
        open={open} danger title={title} body={body}
        confirm="삭제" busy={busy} error={error} onConfirm={remove} onClose={() => setOpen(false)}
      />
    </>
  );
}
