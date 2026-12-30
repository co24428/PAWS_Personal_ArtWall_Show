"use client";

import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, useEffect, useRef, useState, type DragEvent } from "react";
import { createArtwork } from "@/app/actions";
import { isMedium, isSize } from "@/lib/catalog";
import { loadSource, type Source } from "@/lib/client/image";
import { FormError } from "../form-error";
import { InfoFields, type DraftInfo } from "../info-fields";
import { RefPicker, releaseRefs, type RefDraft } from "../ref-picker";
import { AdjustStep } from "./adjust-step";
import { CropStep } from "./crop-step";
import { saveErrorMessage, sendImages, sendRefs, toArtRefs } from "./send-images";
import { StepView } from "./step-view";
import { useImageEdit } from "./use-image-edit";

const LAST_USED = "paws:last-used";
const STEPS = ["pick", "crop", "adjust", "info"] as const;
type Step = (typeof STEPS)[number];
const TITLES: Record<Step, string> = { pick: "그림 올리기", crop: "그림만 잘라내기", adjust: "보정", info: "그림 정보" };

const emptyInfo: DraftInfo = {
  title: "", description: "", subjects: [], media: [], sizeType: "postcard", widthMm: null, heightMm: null, isPublic: true, refsPrivate: false,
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
  const [refs, setRefs] = useState<RefDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  // 여러 장을 고르면 한 장씩 이어서 편집한다
  const [queue, setQueue] = useState<{ files: File[]; index: number }>({ files: [], index: 0 });
  const [note, setNote] = useState("");
  const savedCount = useRef(0);
  const saved = useRef<{ id: string; done: Set<string> } | null>(null);

  const go = (next: Step, direction = STEPS.indexOf(next) > STEPS.indexOf(step) ? "push" : "pop") => {
    setError(undefined);
    startTransition(() => {
      addTransitionType(direction);
      setStep(next);
    });
    window.scrollTo({ top: 0 });
  };

  /** files[from]부터 열 수 있는 사진을 찾아 편집을 시작한다. 남은 사진이 없으면 마친다. */
  const openFrom = async (files: File[], from: number) => {
    let skipped = 0;
    let failure = "";
    for (let index = from; index < files.length; index++) {
      let next: Source;
      try {
        next = await loadSource(files[index]);
      } catch (e) {
        failure = e instanceof Error ? e.message : "사진을 열지 못했어요.";
        skipped++;
        continue;
      }
      const isFirst = from === 0;
      edit.start(next, isFirst ? {} : { filters, border });
      // 이어서 올리는 그림은 분류가 비슷하므로 제목과 설명, 레퍼런스만 비운다
      setInfo((prev) => (isFirst ? withLastUsed(emptyInfo) : { ...prev, title: "", description: "" }));
      releaseRefs(refs);
      setRefs([]);
      setQueue({ files, index });
      setNote(skipped ? `열 수 없는 사진 ${skipped}장은 건너뛰었어요.` : "");
      go("crop", "push");
      return;
    }
    // 열지 못한 사진이 없으면 바로 내 그림으로, 있으면 남아서 알려 준다
    if (!skipped && savedCount.current) return router.push("/me", { transitionTypes: ["pop"] });
    go("pick", "pop");
    if (savedCount.current) setNote(`${savedCount.current}장을 저장했어요. 열 수 없는 사진 ${skipped}장은 건너뛰었어요.`);
    else if (skipped) setError(files.length > 1 ? "고른 사진을 모두 열 수 없었어요. JPG, PNG, WebP, HEIC 사진을 골라 주세요." : failure);
  };

  const pick = async (files: File[]) => {
    if (!files.length || busy) return;
    setBusy(true);
    setError(undefined);
    setNote("");
    savedCount.current = 0;
    await openFrom(files, 0);
    setBusy(false);
  };

  const skip = async () => {
    setBusy(true);
    await openFrom(queue.files, queue.index + 1);
    setBusy(false);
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
      await sendRefs(job.id, refs, job.done);
      const result = await createArtwork({ id: job.id, info: { ...info, border }, imgWidth, imgHeight, editParams: params, refs: toArtRefs(refs) });
      if (result.error) throw new Error(result.error);
      try {
        localStorage.setItem(LAST_USED, JSON.stringify({ media: info.media, sizeType: info.sizeType, widthMm: info.widthMm, heightMm: info.heightMm }));
      } catch {} // 저장소를 막아 둔 브라우저에서는 기본값만 못 채울 뿐이다
      savedCount.current++;
      await openFrom(queue.files, queue.index + 1);
    } catch (e) {
      setError(saveErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const back = STEPS[STEPS.indexOf(step) - 1];
  const next = STEPS[STEPS.indexOf(step) + 1];

  const total = queue.files.length;
  const isLast = queue.index === total - 1;
  const carried = queue.index > 0 && (border.width > 0 || Object.values(filters).some(Boolean));

  return (
    <div className="mx-auto max-w-xl">
      {step !== "pick" && total > 1 && (
        <div className="mb-4">
          <p className="text-sm font-medium text-muted" role="status">{total}장 중 {queue.index + 1}번째</p>
          <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-fill">
            <div className="h-full origin-left rounded-full bg-accent transition-transform duration-500 ease-ios" style={{ transform: `scaleX(${(queue.index + 1) / total})` }} />
          </div>
        </div>
      )}
      <h1 className="mb-5 text-2xl font-bold">{TITLES[step]}</h1>
      {note && (step === "pick" || step === "crop") && <p role="status" className="mb-4 rounded-xl bg-fill px-4 py-3 text-sm">{note}</p>}
      {step === "adjust" && carried && <p className="mb-4 rounded-xl bg-fill px-4 py-3 text-sm">앞 그림의 보정과 테두리를 이어서 적용했어요.</p>}
      <StepView key={`${queue.index}-${step}`}>
        {step === "pick" && <PickStep busy={busy} onPick={pick} />}
        {step === "crop" && <CropStep edit={edit} />}
        {step === "adjust" && <AdjustStep edit={edit} onError={setError} />}
        {step === "info" && (
          <div className="space-y-7">
            <InfoFields value={info} onChange={setInfo} />
            <RefPicker
              value={refs} onChange={setRefs} isPublic={info.isPublic}
              isPrivate={info.refsPrivate} onPrivateChange={(refsPrivate) => setInfo((prev) => ({ ...prev, refsPrivate }))}
            />
          </div>
        )}
      </StepView>
      <FormError message={error} />
      {step !== "pick" && (
        <div className="mt-6 flex gap-2">
          {step === "crop" && total > 1 ? (
            <button type="button" className="btn-quiet" onClick={skip} disabled={busy}>건너뛰기</button>
          ) : (
            <button type="button" className="btn-quiet" onClick={() => go(back)} disabled={busy}>{step === "crop" ? "다른 사진" : "이전"}</button>
          )}
          {next ? (
            <button type="button" className="btn-primary flex-1" onClick={() => go(next)} disabled={busy}>다음</button>
          ) : (
            <button type="button" className="btn-primary flex-1" onClick={save} disabled={busy}>{busy ? "저장 중…" : isLast ? "저장" : "저장하고 다음 그림"}</button>
          )}
        </div>
      )}
    </div>
  );
}

function PickStep({ busy, onPick }: { busy: boolean; onPick: (files: File[]) => void }) {
  const [over, setOver] = useState(false);
  const input = (id: string, capture?: "environment") => (
    <input
      id={id} type="file" accept="image/*,.heic,.heif" capture={capture} multiple={!capture} className="peer sr-only" disabled={busy}
      onChange={(e) => { onPick([...(e.target.files ?? [])]); e.target.value = ""; }}
    />
  );
  return (
    <div
      onDragOver={(e: DragEvent) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e: DragEvent) => { e.preventDefault(); setOver(false); onPick([...e.dataTransfer.files]); }}
      className={`rounded-3xl border-2 border-dashed px-6 py-16 text-center transition-colors ${over ? "border-accent bg-fill" : "border-line bg-paper"}`}
    >
      <p className="font-medium" role="status">{busy ? "사진을 여는 중…" : "그림을 찍거나 사진을 골라 주세요"}</p>
      <p className="mt-1 text-sm text-muted">여러 장을 고르면 한 장씩 이어서 편집해요. 비스듬히 찍어도 반듯하게 펼 수 있어요.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <div>{input("camera", "environment")}<label htmlFor="camera" className="btn-quiet cursor-pointer peer-focus-visible:outline-2 pointer-fine:hidden">촬영하기</label></div>
        <div>{input("album")}<label htmlFor="album" className="btn-primary cursor-pointer peer-focus-visible:outline-2">사진 고르기</label></div>
      </div>
    </div>
  );
}
