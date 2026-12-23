"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteArtwork } from "@/app/actions";
import { clearGrids } from "@/lib/client/grid-cache";
import { ConfirmDialog } from "./confirm-dialog";

export function DeleteArtwork({ id }: { id: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const remove = async () => {
    setBusy(true);
    const result = await deleteArtwork(id).catch(() => ({ error: "삭제하지 못했어요. 다시 시도해 주세요." }));
    if (!result.error) {
      clearGrids();
      return router.replace("/me", { transitionTypes: ["pop"] });
    }
    setError(result.error);
    setBusy(false);
  };
  return (
    <>
      <button className="btn-quiet text-danger" onClick={() => { setError(undefined); setOpen(true); }}>삭제</button>
      <ConfirmDialog
        open={open} danger title="이 그림을 삭제할까요?" body="아트월에서도 사라지고, 되돌릴 수 없어요."
        confirm="삭제" busy={busy} error={error} onConfirm={remove} onClose={() => setOpen(false)}
      />
    </>
  );
}
