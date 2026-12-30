"use client";

import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, useCallback, useEffect, useRef, useState } from "react";
import { reeditArtwork } from "@/app/actions";
import { clearGrids } from "@/lib/client/grid-cache";
import { loadSource } from "@/lib/client/image";
import { parseEditParams } from "@/lib/crop";
import type { Border } from "@/lib/types";
import { FormError } from "../form-error";
import { AdjustStep } from "./adjust-step";
import { BackButton } from "../back-button";
import { TopBar } from "../top-bar";
import { CropStep, DarkBackdrop, darkNext } from "./crop-step";
import { StepBack } from "./step-back";
import { saveErrorMessage, sendImages } from "./send-images";
import { StepView } from "./step-view";
import { useImageEdit } from "./use-image-edit";

/** 보관해 둔 원본에서 저장된 편집을 이어서 고친다. 원본에서 다시 만들므로 여러 번 고쳐도 화질이 나빠지지 않는다. */
export function ReeditFlow({ id, savedParams, savedBorder }: { id: string; savedParams: unknown; savedBorder: Border }) {
  const router = useRouter();
  const edit = useImageEdit();
  const { source, output, filters, border, start } = edit;
  const [step, setStep] = useState<"crop" | "adjust">("crop");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const saved = useRef<{ rev: string; done: Set<string> } | null>(null);
  const opening = useRef(false);

  const open = useCallback(async () => {
    if (opening.current) return;
    opening.current = true;
    setError(undefined);
    try {
      const res = await fetch(`/img/${id}/original`);
      if (!res.ok) throw new Error();
      start(await loadSource(await res.blob()), { params: parseEditParams(savedParams), border: savedBorder });
    } catch {
      setError("원본 사진을 불러오지 못했어요.");
    } finally {
      opening.current = false;
    }
  }, [id, savedParams, savedBorder, start]);

  // 화면이 열리면 원본을 한 번 불러온다. 저장 뒤 서버 값이 새로 와도 편집 중인 내용을 덮지 않는다.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    open();
  }, [open]);

  useEffect(() => { saved.current = null; }, [output, filters]);

  const go = (next: typeof step) => {
    setError(undefined);
    startTransition(() => {
      addTransitionType(next === "adjust" ? "push" : "pop");
      setStep(next);
    });
    window.scrollTo({ top: 0 });
  };

  const save = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const { image, thumb, imgWidth, imgHeight, params } = await edit.render();
      const job = (saved.current ??= { rev: crypto.randomUUID(), done: new Set() });
      await sendImages(id, { image, thumb }, job.done, job.rev);
      const result = await reeditArtwork(id, { rev: job.rev, imgWidth, imgHeight, editParams: params, border });
      if (result.error) throw new Error(result.error);
      clearGrids();
      router.back();
    } catch (e) {
      setError(saveErrorMessage(e));
      setBusy(false);
    }
  };

  if (!source) {
    return (
      <>
        <TopBar left={<BackButton close />} title="다시 편집" />
        {error ? (
          <div className="py-16 text-center">
            <FormError message={error} />
            <button className="btn-quiet mt-4" onClick={open}>다시 시도</button>
          </div>
        ) : <p role="status" className="py-20 text-center text-muted">원본 사진을 여는 중…</p>}
      </>
    );
  }
  return (
    <StepView key={step}>
      {step === "crop" ? (
        <div className="text-white">
          <DarkBackdrop />
          <TopBar dark left={<BackButton close dark />} title="다시 편집" right={<button className={darkNext} onClick={() => go("adjust")}>다음</button>} />
          <CropStep edit={edit} left={<span />} />
        </div>
      ) : (
        <>
          <TopBar left={<StepBack onClick={() => go("crop")} disabled={busy} />} title="보정" right={<button className="btn-primary" onClick={save} disabled={busy}>{busy ? "저장 중…" : "저장"}</button>} />
          <FormError message={error} />
          <AdjustStep edit={edit} onError={setError} />
        </>
      )}
    </StepView>
  );
}
