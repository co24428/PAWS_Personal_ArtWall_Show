"use client";

import { useEffect, useRef } from "react";

export function ConfirmDialog({ open, title, body, confirm, danger, busy, error, onConfirm, onClose }: {
  open: boolean; title: string; body: string; confirm: string; danger?: boolean; busy?: boolean; error?: string;
  onConfirm: () => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog
      ref={ref} className="sheet" aria-labelledby="confirm-title" onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
    >
      <h2 id="confirm-title" className="text-[1.375rem] leading-7 font-bold">{title}</h2>
      <p className="mt-1 text-base text-[#5c5c61]">{body}</p>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex gap-2">
        <button className="btn-quiet flex-1" onClick={onClose}>취소</button>
        <button className={`${danger ? "btn-danger" : "btn-primary"} flex-1`} onClick={onConfirm} disabled={busy}>{confirm}</button>
      </div>
    </dialog>
  );
}
