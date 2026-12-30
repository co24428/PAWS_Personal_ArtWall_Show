"use client";

import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, useEffect, useRef, useState } from "react";
import { createArtwork } from "@/app/actions";
import { today } from "@/lib/dates";
import { isMedium, isSize } from "@/lib/catalog";
import { loadSource, type Source } from "@/lib/client/image";
import { takePendingFiles } from "@/lib/client/pending-files";
import { TOPICS } from "@/lib/topics";
import { FormError } from "../form-error";
import { InfoFields, type DraftInfo } from "../info-fields";
import { RefPicker, StepPicker, releaseRefs, type RefDraft } from "../ref-picker";
import { AdjustStep } from "./adjust-step";
import { BackButton } from "../back-button";
import { TopBar } from "../top-bar";
import { CropStep, DarkBackdrop, darkNext } from "./crop-step";
import { PICK_HINT, PickFiles } from "./pick-files";
import { StepBack } from "./step-back";
import { saveErrorMessage, sendImages, sendRefs, toArtRefs } from "./send-images";
import { StepView } from "./step-view";
import { useImageEdit } from "./use-image-edit";

const LAST_USED = "paws:last-used";
const STEPS = ["pick", "crop", "adjust", "info"] as const;
type Step = (typeof STEPS)[number];

const emptyInfo: DraftInfo = {
  title: "", description: "", subjects: [], media: [], sizeType: "postcard", widthMm: null, heightMm: null, isPublic: true, refsPrivate: false,
  drawnOn: "", topic: null,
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

/** topic은 홈에서 주제를 고르고 들어왔을 때 미리 골라 두는 주제 */
export function UploadFlow({ topic }: { topic: number | null }) {
  const router = useRouter();
  const edit = useImageEdit();
  const { source, output, filters, border } = edit;
  const [step, setStep] = useState<Step>("pick");
  const [info, setInfo] = useState(emptyInfo);
  const [refs, setRefs] = useState<RefDraft[]>([]);
  const [steps, setSteps] = useState<RefDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  // 여러 장을 고르면 한 장씩 이어서 편집한다
  const [queue, setQueue] = useState<{ files: File[]; index: number }>({ files: [], index: 0 });
  const [note, setNote] = useState("");
  const [thumb, setThumb] = useState("");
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
      // 이어서 올리는 그림은 분류가 비슷하므로 제목과 설명, 사진만 비운다
      setInfo((prev) => (isFirst ? withLastUsed({ ...emptyInfo, drawnOn: today(), topic }) : { ...prev, title: "", description: "" }));
      releaseRefs([...refs, ...steps]);
      setRefs([]);
      setSteps([]);
      setQueue({ files, index });
      setNote(skipped ? `열 수 없는 사진 ${skipped}장은 건너뛰었어요.` : "");
      go("crop", "push");
      return;
    }
    // 열지 못한 사진이 없으면 바로 내 그림으로, 있으면 남아서 알려 준다
    if (!skipped && savedCount.current) return router.push("/me", { transitionTypes: ["down"] });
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

  // 탭 바의 시트에서 고른 사진이 있으면 바로 편집을 시작한다
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    pick(takePendingFiles());
  });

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
      await sendRefs(job.id, [...refs, ...steps], job.done);
      const result = await createArtwork({ id: job.id, info: { ...info, border }, imgWidth, imgHeight, editParams: params, refs: toArtRefs(refs), steps: toArtRefs(steps) });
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

  const total = queue.files.length;
  const isLast = queue.index === total - 1;
  const carried = queue.index > 0 && (border.width > 0 || Object.values(filters).some(Boolean));
  const progress = total > 1 && <span className="block text-[0.8125rem] font-normal text-muted" role="status">{total}장 중 {queue.index + 1}번째</span>;
  const noteBox = "mb-4 rounded-2xl px-4 py-3 text-sm";

  return (
    <div className="mx-auto -mt-[calc(1rem+env(safe-area-inset-top))] max-w-xl md:-mt-6">
      <StepView key={`${queue.index}-${step}`}>
        {step === "pick" && (
          <>
            <TopBar left={<BackButton close />} title="그림 올리기" />
            {note && <p role="status" className={`${noteBox} bg-fill`}>{note}</p>}
            <p className="mb-5 text-base text-[#5c5c61]" role="status">{busy ? "사진을 여는 중…" : PICK_HINT}</p>
            {topic !== null && <p className="mb-5 rounded-2xl bg-paper px-4 py-3 text-base"><span className="text-muted">주제</span> {TOPICS[topic]}</p>}
            <PickFiles onPick={pick} disabled={busy} />
          </>
        )}
        {step === "crop" && (
          <div className="text-white">
            <DarkBackdrop />
            <TopBar dark left={<BackButton close dark />} title={<>그림만 잘라내기{progress}</>} right={<button type="button" className={darkNext} onClick={() => go("adjust")} disabled={busy}>다음</button>} />
            {note && <p role="status" className={`${noteBox} bg-white/12`}>{note}</p>}
            <CropStep
              edit={edit}
              left={total > 1
                ? <button type="button" className="press h-11 px-1.5 disabled:opacity-35" onClick={skip} disabled={busy}>건너뛰기</button>
                : <button type="button" className="press h-11 px-1.5" onClick={() => go("pick")}>다른 사진</button>}
            />
          </div>
        )}
        {step === "adjust" && (
          <>
            <TopBar left={<StepBack onClick={() => go("crop")} />} title={<>보정{progress}</>} right={<button type="button" className="btn-primary" onClick={() => { setThumb(edit.preview()); go("info"); }}>다음</button>} />
            {carried && <p className={`${noteBox} bg-fill`}>앞 그림의 보정과 테두리를 이어서 적용했어요.</p>}
            <AdjustStep edit={edit} onError={setError} />
          </>
        )}
        {step === "info" && (
          <>
            <TopBar
              left={<StepBack onClick={() => go("adjust")} disabled={busy} />} title={<>그림 정보{progress}</>}
              right={<button type="button" className="btn-primary" onClick={save} disabled={busy}>{busy ? "저장 중…" : isLast ? "저장" : "저장하고 다음"}</button>}
            />
            <FormError message={error} />
            <div className="space-y-6">
              <InfoFields
                value={info} onChange={setInfo}
                // eslint-disable-next-line @next/next/no-img-element -- 브라우저 안에서 만든 미리보기
                thumb={<img src={thumb} alt="올릴 그림" className="max-h-21.5 w-15.5 object-contain" style={border.width ? { border: `1px solid ${border.color}` } : undefined} />}
              />
              <StepPicker value={steps} onChange={setSteps} />
              <RefPicker
                value={refs} onChange={setRefs} isPublic={info.isPublic}
                isPrivate={info.refsPrivate} onPrivateChange={(refsPrivate) => setInfo((prev) => ({ ...prev, refsPrivate }))}
              />
            </div>
          </>
        )}
      </StepView>
      {step !== "info" && <FormError message={error} />}
    </div>
  );
}
