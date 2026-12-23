"use client";

import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, useEffect, useMemo, useRef, useState, ViewTransition, type DragEvent } from "react";
import { createArtwork } from "@/app/actions";
import { isMedium, isSize } from "@/lib/catalog";
import { encode, loadSource, resize, type Source } from "@/lib/client/image";
import { NO_FILTERS, Warper, type Filters } from "@/lib/client/warp";
import { fullCorners, initialCorners, outputSize, rotateCorners, type Corners, type CropRatio } from "@/lib/crop";
import type { Border } from "@/lib/types";
import { BorderPicker, NO_BORDER } from "../border-picker";
import { FormError } from "../form-error";
import { InfoFields, type DraftInfo } from "../info-fields";
import { Segmented } from "../segmented";
import { CropEditor } from "./crop-editor";

const IMAGE_MAX = 2048;
const THUMB_MAX = 640;
const LAST_USED = "paws:last-used";
const STEPS = ["pick", "crop", "adjust", "info"] as const;
type Step = (typeof STEPS)[number];
const TITLES: Record<Step, string> = { pick: "그림 올리기", crop: "그림만 잘라내기", adjust: "보정", info: "그림 정보" };

const SLIDERS: [keyof Filters, string, number][] = [
  ["brightness", "밝기", -100], ["contrast", "대비", -100], ["saturation", "채도", -100], ["sharpness", "선명도", 0], ["warmth", "색온도", -100],
];

const emptyInfo: DraftInfo = {
  title: "", description: "", subject: null, media: [], sizeType: "postcard", widthMm: null, heightMm: null, isPublic: true,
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
  const [step, setStep] = useState<Step>("pick");
  const [source, setSource] = useState<Source | null>(null);
  const [corners, setCorners] = useState<Corners>(fullCorners);
  const [ratio, setRatio] = useState<CropRatio>("square");
  const [ratioChosen, setRatioChosen] = useState(false);
  const [turns, setTurns] = useState(0);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [border, setBorder] = useState<Border>(NO_BORDER);
  const [info, setInfo] = useState(emptyInfo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const saved = useRef<{ id: string; done: Set<string> } | null>(null);

  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url); }, [source]);

  // 편집하던 내용이 새로고침으로 사라지기 전에 브라우저가 한 번 묻는다
  useEffect(() => {
    if (!source) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [source]);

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
      const next = await loadSource(file);
      setSource(next);
      setCorners(initialCorners(next.canvas.width, next.canvas.height));
      setRatio("square");
      setRatioChosen(false);
      setTurns(0);
      setFilters(NO_FILTERS);
      setBorder(NO_BORDER);
      setInfo(withLastUsed(emptyInfo));
      go("crop");
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 열지 못했어요.");
    } finally {
      setBusy(false);
    }
  };

  const edit = useMemo(() => {
    if (!source) return null;
    const { width, height } = source.canvas;
    const rotated = rotateCorners(corners, turns);
    return { corners: rotated, size: outputSize(rotated, width, height, ratio, IMAGE_MAX) };
  }, [source, corners, turns, ratio]);

  // 편집이 바뀌면 새 그림으로 취급한다. 바뀌지 않았다면 실패한 저장을 이어서 한다.
  useEffect(() => { saved.current = null; }, [edit, filters]);

  const save = async () => {
    if (!source || !edit || busy) return;
    const { subject } = info;
    if (!subject) return setError("대상을 골라 주세요.");
    if (!info.media.length) return setError("재료를 하나 이상 골라 주세요.");
    setBusy(true);
    setError(undefined);
    let warper: Warper | undefined;
    try {
      warper = new Warper(source.canvas);
      const canvas = resize(warper.render(edit.corners, edit.size, filters), IMAGE_MAX);
      const files = { original: source.blob, image: await encode(canvas), thumb: await encode(resize(canvas, THUMB_MAX)) };
      const job = (saved.current ??= { id: crypto.randomUUID(), done: new Set() });
      await Promise.all(
        Object.entries(files).map(async ([kind, body]) => {
          if (job.done.has(kind)) return;
          const res = await fetch(`/api/uploads/${job.id}/${kind}`, { method: "PUT", body });
          if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "이미지를 올리지 못했어요. 다시 저장해 주세요.");
          job.done.add(kind);
        }),
      );
      const result = await createArtwork({
        id: job.id, info: { ...info, subject, border }, imgWidth: canvas.width, imgHeight: canvas.height,
        editParams: { corners, ratio, turns, filters },
      });
      if (result.error) throw new Error(result.error);
      try {
        localStorage.setItem(LAST_USED, JSON.stringify({ media: info.media, sizeType: info.sizeType, widthMm: info.widthMm, heightMm: info.heightMm }));
      } catch {} // 저장소를 막아 둔 브라우저에서는 기본값만 못 채울 뿐이다
      router.push("/me", { transitionTypes: ["pop"] });
    } catch (e) {
      setError(e instanceof TypeError ? "인터넷 연결을 확인하고 다시 저장해 주세요." : e instanceof Error ? e.message : "저장하지 못했어요.");
      setBusy(false);
    } finally {
      warper?.dispose();
    }
  };

  const back = STEPS[STEPS.indexOf(step) - 1];
  const next = STEPS[STEPS.indexOf(step) + 1];

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-5 text-2xl font-bold">{TITLES[step]}</h1>
      <ViewTransition key={step} enter={{ push: "push", pop: "pop", default: "none" }} exit={{ push: "push", pop: "pop", default: "none" }} default="none">
        <div>
          {step === "pick" && <PickStep busy={busy} onPick={pick} />}
          {step === "crop" && source && (
            <div className="space-y-5">
              <CropEditor
                source={source} corners={corners}
                onChange={(next, cornerMoved) => {
                  setCorners(next);
                  // 모양을 직접 잡기 시작하면 정사각형으로 펴서 찌그러지지 않게 자동 비율로 바꾼다
                  if (cornerMoved && !ratioChosen) setRatio("auto");
                }}
              />
              <p className="text-center text-sm text-muted">점 네 개를 그림 모서리에 맞춰 주세요.</p>
              <Segmented
                label="결과 비율" value={ratio} options={[["square", "1:1"], ["auto", "집은 모양"], ["postcard", "엽서"]]}
                onChange={(r) => { setRatio(r); setRatioChosen(true); }}
              />
              <div className="flex justify-center gap-2">
                <button type="button" className="btn-quiet" onClick={() => { setCorners(fullCorners); if (!ratioChosen) setRatio("auto"); }}>사진 전체</button>
                <button type="button" className="btn-quiet" onClick={() => { setCorners(initialCorners(source.canvas.width, source.canvas.height)); setRatio("square"); setRatioChosen(false); setTurns(0); }}>처음으로</button>
              </div>
            </div>
          )}
          {step === "adjust" && source && edit && (
            <AdjustStep {...{ source, edit, filters, setFilters, border, setBorder }} onRotate={() => setTurns((t) => (t + 1) % 4)} onError={setError} />
          )}
          {step === "info" && <InfoFields value={info} onChange={setInfo} />}
        </div>
      </ViewTransition>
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

function AdjustStep({ source, edit, filters, setFilters, border, setBorder, onRotate, onError }: {
  source: Source; edit: { corners: Corners; size: { width: number; height: number } };
  filters: Filters; setFilters: (f: Filters) => void; border: Border; setBorder: (b: Border) => void;
  onRotate: () => void; onError: (message: string) => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const warper = useRef<Warper | null>(null);
  const [comparing, setComparing] = useState(false);
  const [tab, setTab] = useState<"filters" | "border">("filters");

  useEffect(() => {
    try {
      warper.current = new Warper(source.canvas);
      warper.current.canvas.className = "block size-full object-cover";
      holder.current!.append(warper.current.canvas);
    } catch (e) {
      onError(e instanceof Error ? e.message : "사진 편집기를 열지 못했어요.");
    }
    return () => {
      warper.current?.canvas.remove();
      warper.current?.dispose();
      warper.current = null;
    };
  }, [source, onError]);

  useEffect(() => {
    const scale = Math.min(1, 1000 / Math.max(edit.size.width, edit.size.height));
    const size = { width: Math.max(1, Math.round(edit.size.width * scale)), height: Math.max(1, Math.round(edit.size.height * scale)) };
    const frame = requestAnimationFrame(() => {
      try {
        warper.current?.render(edit.corners, size, comparing ? NO_FILTERS : filters);
      } catch (e) {
        onError(e instanceof Error ? e.message : "보정하지 못했어요.");
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [edit, filters, comparing, source, onError]);

  const ratio = edit.size.width / edit.size.height;
  const changed = Object.values(filters).some(Boolean);
  const compare = {
    onPointerDown: () => setComparing(true), onPointerUp: () => setComparing(false),
    onPointerLeave: () => setComparing(false), onPointerCancel: () => setComparing(false),
  };
  return (
    <div className="space-y-5">
      <div className="flex justify-center">
        <div className="@container shadow-lg" style={{ width: `min(100%, calc(46dvh * ${ratio}))` }}>
          <div style={{ padding: `${border.width}cqw`, background: border.color, aspectRatio: ratio }}>
            <div ref={holder} data-testid="preview" className="size-full touch-pan-y" {...compare} />
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-2">
        <button type="button" className="btn-quiet" onClick={onRotate}>90° 돌리기</button>
        <button
          type="button" className="btn-quiet select-none" disabled={!changed} aria-pressed={comparing} {...compare}
          onKeyDown={(e) => e.key === " " && setComparing(true)} onKeyUp={() => setComparing(false)} onContextMenu={(e) => e.preventDefault()}
        >누르는 동안 원본</button>
      </div>
      <Segmented label="편집 항목" value={tab} onChange={setTab} options={[["filters", "보정"], ["border", "테두리"]]} />
      {tab === "filters" ? (
        <div>
          {SLIDERS.map(([key, name, min]) => (
            <label key={key} className="grid grid-cols-[3.5rem_1fr_2.5rem] items-center gap-3 text-sm font-medium">
              {name}
              <input type="range" min={min} max={100} value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: Number(e.target.value) })} />
              <output className="text-right text-muted tabular-nums">{filters[key]}</output>
            </label>
          ))}
          <div className="mt-2 text-center">
            <button type="button" className="press min-h-11 px-4 text-sm font-medium text-accent disabled:text-muted disabled:opacity-60" disabled={!changed} onClick={() => setFilters(NO_FILTERS)}>보정 초기화</button>
          </div>
        </div>
      ) : (
        <BorderPicker value={border} onChange={setBorder} />
      )}
    </div>
  );
}
