"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { clampCrop, cropSide, MAX_ZOOM, type AvatarCrop } from "@/lib/avatar-crop";
import { encode, loadSource, type Source } from "@/lib/client/image";
import type { Person } from "@/lib/types";
import { Avatar } from "./avatar";
import { Range } from "./range";
import { FormError } from "./form-error";

const VIEW = 264;
const OUTPUT = 512;

/** 프로필 사진 고르기. 이름이나 소개와 별개로 바로 저장된다. */
export function AvatarEditor({ person }: { person: Person }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [crop, setCrop] = useState<AvatarCrop>({ x: 0, y: 0, zoom: 1 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url); }, [source]);

  const pick = async (file?: File) => {
    if (!file || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const next = await loadSource(file);
      setSource(next);
      setCrop({ x: next.canvas.width / 2, y: next.canvas.height / 2, zoom: 1 });
      dialog.current?.showModal();
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 열지 못했어요.");
    } finally {
      setBusy(false);
    }
  };

  const send = async (init: RequestInit) => {
    setBusy(true);
    setError(undefined);
    try {
      const res = await fetch("/api/avatar", init);
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "저장하지 못했어요. 다시 시도해 주세요.");
      dialog.current?.close();
      router.refresh();
    } catch (e) {
      setError(e instanceof TypeError ? "인터넷 연결을 확인하고 다시 시도해 주세요." : e instanceof Error ? e.message : "저장하지 못했어요.");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!source) return;
    const side = cropSide(source.canvas, crop.zoom);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = OUTPUT;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source.canvas, crop.x - side / 2, crop.y - side / 2, side, side, 0, 0, OUTPUT, OUTPUT);
    await send({ method: "PUT", body: await encode(canvas) });
  };

  return (
    <div className="mb-7 flex items-center gap-5">
      <Avatar person={person} className="size-22 text-3xl" />
      <div>
        <div className="flex flex-wrap gap-2">
          <div>
            <input
              id="avatar" type="file" accept="image/*,.heic,.heif" className="peer sr-only" disabled={busy}
              onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }}
            />
            <label htmlFor="avatar" className="btn-quiet cursor-pointer peer-focus-visible:outline-3 peer-focus-visible:outline-[#6fa593]">{person.avatar ? "사진 바꾸기" : "프로필 사진 넣기"}</label>
          </div>
          {person.avatar && <button type="button" className="btn-quiet text-danger" disabled={busy} onClick={() => send({ method: "DELETE" })}>사진 지우기</button>}
        </div>
        {/* 시트가 열려 있을 때는 시트 안에서 알린다 */}
        {!source && <FormError message={error} />}
      </div>

      <dialog ref={dialog} className="sheet" aria-labelledby="avatar-title" onClose={() => { setSource(null); setError(undefined); }}>
        <h2 id="avatar-title" className="text-[1.375rem] leading-7 font-bold">프로필 사진</h2>
        <p className="mt-1 text-sm text-muted">끌어서 옮기고, 두 손가락이나 막대로 확대하세요.</p>
        {source && <Cropper source={source} crop={crop} onChange={setCrop} />}
        {source && <FormError message={error} />}
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-quiet flex-1" onClick={() => dialog.current?.close()}>취소</button>
          <button type="button" className="btn-primary flex-1" onClick={save} disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
        </div>
      </dialog>
    </div>
  );
}

function Cropper({ source, crop, onChange }: { source: Source; crop: AvatarCrop; onChange: (update: (crop: AvatarCrop) => AvatarCrop) => void }) {
  const size = source.canvas;
  const scale = VIEW / cropSide(size, crop.zoom);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  const move = (e: PointerEvent) => {
    const before = pointers.current.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, now);
    // 두 손가락이면 각 손가락의 이동이 절반씩 중심 이동에 들어간다
    const share = other ? 0.5 : 1;
    const zoom = other ? Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(before.x - other.x, before.y - other.y)) : 1;
    onChange((c) => {
      const s = VIEW / cropSide(size, c.zoom);
      return clampCrop({ x: c.x - ((now.x - before.x) * share) / s, y: c.y - ((now.y - before.y) * share) / s, zoom: c.zoom * zoom }, size);
    });
  };
  const end = (e: PointerEvent) => pointers.current.delete(e.pointerId);

  return (
    <>
      <div
        data-testid="avatar-crop" role="group" aria-label="사진 위치. 방향키로 옮길 수 있어요" tabIndex={0}
        className="relative mx-auto mt-5 cursor-grab touch-none overflow-hidden rounded-full bg-fill select-none active:cursor-grabbing"
        style={{ width: VIEW, height: VIEW }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }}
        onPointerMove={move} onPointerUp={end} onPointerCancel={end}
        onKeyDown={(e) => {
          const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (!d) return;
          e.preventDefault();
          onChange((c) => clampCrop({ ...c, x: c.x + (d[0] * 8) / scale, y: c.y + (d[1] * 8) / scale }, size));
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저 안의 임시 파일 */}
        <img
          src={source.url} alt="프로필로 쓸 사진" draggable={false} className="absolute top-0 left-0 max-w-none origin-top-left"
          style={{
            width: size.width * scale, height: size.height * scale,
            transform: `translate(${VIEW / 2 - crop.x * scale}px, ${VIEW / 2 - crop.y * scale}px)`,
          }}
        />
      </div>
      <div className="mx-auto mt-3 max-w-66"><Range aria-label="확대" min={1} max={MAX_ZOOM} step={0.01} value={crop.zoom} onValue={(zoom) => onChange((c) => clampCrop({ ...c, zoom }, size))} /></div>
    </>
  );
}
