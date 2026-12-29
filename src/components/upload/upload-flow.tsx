"use client";

import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, useEffect, useRef, useState, type DragEvent } from "react";
import { createArtwork } from "@/app/actions";
import { isMedium, isSize } from "@/lib/catalog";
import { loadSource } from "@/lib/client/image";
import { FormError } from "../form-error";
import { InfoFields, type DraftInfo } from "../info-fields";
import { AdjustStep } from "./adjust-step";
import { CropStep } from "./crop-step";
import { saveErrorMessage, sendImages } from "./send-images";
import { StepView } from "./step-view";
import { useImageEdit } from "./use-image-edit";

const LAST_USED = "paws:last-used";
const STEPS = ["pick", "crop", "adjust", "info"] as const;
type Step = (typeof STEPS)[number];
const TITLES: Record<Step, string> = { pick: "그림 올리기", crop: "그림만 잘라내기", adjust: "보정", info: "그림 정보" };

const emptyInfo: DraftInfo = {
  title: "", description: "", subjects: [], media: [], sizeType: "postcard", widthMm: null, heightMm: null, isPublic: true,
};

/** 재료와 크기는 보통 이어서 같은 것을 쓰므로 직전 값을 채워 둔다. */
function withLastUsed(info: DraftInfo): DraftInfo {
  try {
    const last = JSON.parse(localStorage.getItem(LAST_USED) ?? "{}");
    return {
      ...info,
      media: Array.isArray(last.media) ? last.media.filter(isMedium) : info.media,
      sizeType: last.sizeType === null || isSize(last.sizeType) ? last.sizeType : info.sizeType,
      widthMm: Number(last.widthMm) || null,
      heightMm: Number(last.heightMm) || null,
    };
  } catch {
    return info;
  }
}

export function UploadFlow() {
  const router = useRouter();
  const edit = useImageEdit();
  const { source, output, filters, border } = edit;
  const [step, setStep] = useState<Step>("pick");
  const [info, setInfo] = useState(emptyInfo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const saved = useRef<{ id: string; done: Set<string> } | null>(null);

  const go = (next: Step) => {
    setError(undefined);
    startTransition(() => {
      addTransitionType(STEPS.indexOf(next) > STEPS.indexOf(step) ? "push" : "pop");
      setStep(next);
    });
    window.scrollTo({ top: 0 });
  };

  const pick = async (file: File | undefined) => {
    if (!file || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      edit.start(await loadSource(file));
      setInfo(withLastUsed(emptyInfo));
      go("crop");
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 열지 못했어요.");
    } finally {
      setBusy(false);
    }
  };

  // 편집이 바뀌면 새 그림으로 취급한다. 바뀌지 않았다면 실패한 저장을 이어서 한다.
  useEffect(() => { saved.current = null; }, [output, filters]);

  const save = async () => {
    if (!source || busy) return;
    if (!info.subjects.length) return setError("대상을 하나 이상 골라 주세요.");
    if (!info.media.length) return setError("재료를 하나 이상 골라 주세요.");
    setBusy(true);
    setError(undefined);
    try {
      const { image, thumb, imgWidth, imgHeight, params } = await edit.render();
      const job = (saved.current ??= { id: crypto.randomUUID(), done: new Set() });
      await sendImages(job.id, { original: source.blob, image, thumb }, job.done);
      const result = await createArtwork({ id: job.id, info: { ...info, border }, imgWidth, imgHeight, editParams: params });
      if (result.error) throw new Error(result.error);
      try {
        localStorage.setItem(LAST_USED, JSON.stringify({ media: info.media, sizeType: info.sizeType, widthMm: info.widthMm, heightMm: info.heightMm }));
      } catch {} // 저장소를 막아 둔 브라우저에서는 기본값만 못 채울 뿐이다
      router.push("/me", { transitionTypes: ["pop"] });
    } catch (e) {
      setError(saveErrorMessage(e));
      setBusy(false);
    }
  };

  const back = STEPS[STEPS.indexOf(step) - 1];
  const next = STEPS[STEPS.indexOf(step) + 1];

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-5 text-2xl font-bold">{TITLES[step]}</h1>
      <StepView key={step}>
        {step === "pick" && <PickStep busy={busy} onPick={pick} />}
        {step === "crop" && <CropStep edit={edit} />}
        {step === "adjust" && <AdjustStep edit={edit} onError={setError} />}
        {step === "info" && <InfoFields value={info} onChange={setInfo} />}
      </StepView>
      <FormError message={error} />
      {step !== "pick" && (
        <div className="mt-6 flex gap-2">
          <button type="button" className="btn-quiet" onClick={() => go(back)} disabled={busy}>{step === "crop" ? "다른 사진" : "이전"}</button>
          {next ? (
            <button type="button" className="btn-primary flex-1" onClick={() => go(next)}>다음</button>
          ) : (
            <button type="button" className="btn-primary flex-1" onClick={save} disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
          )}
        </div>
      )}
    </div>
  );
}

function PickStep({ busy, onPick }: { busy: boolean; onPick: (file?: File) => void }) {
  const [over, setOver] = useState(false);
  const input = (id: string, capture?: "environment") => (
    <input
      id={id} type="file" accept="image/*,.heic,.heif" capture={capture} className="peer sr-only" disabled={busy}
      onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ""; }}
    />
  );
  return (
    <div
      onDragOver={(e: DragEvent) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e: DragEvent) => { e.preventDefault(); setOver(false); onPick(e.dataTransfer.files[0]); }}
      className={`rounded-3xl border-2 border-dashed px-6 py-16 text-center transition-colors ${over ? "border-accent bg-fill" : "border-line bg-paper"}`}
    >
      <p className="font-medium" role="status">{busy ? "사진을 여는 중…" : "그림을 찍거나 사진을 골라 주세요"}</p>
      <p className="mt-1 text-sm text-muted">비스듬히 찍어도 다음 단계에서 반듯하게 펼 수 있어요.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <div>{input("camera", "environment")}<label htmlFor="camera" className="btn-quiet cursor-pointer peer-focus-visible:outline-2 pointer-fine:hidden">촬영하기</label></div>
        <div>{input("album")}<label htmlFor="album" className="btn-primary cursor-pointer peer-focus-visible:outline-2">사진 고르기</label></div>
      </div>
    </div>
  );
}
