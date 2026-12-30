"use client";

import Konva from "konva";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Image as KonvaImage, Layer, Rect, Stage, Transformer } from "react-konva";
import type { ArtworkThumb, FrameId, Wall } from "@/lib/types";
import {
  addItem, alignToGrid, changeSettings, dropItem, gridOf, isAligned, isInside, moveLayer, PRESETS, setFrame, WALL_COLORS, type LayerMove,
} from "@/lib/wall-layout";
import { ArtImage } from "../art-image";
import { Swatch } from "../border-picker";
import { ConfirmDialog } from "../confirm-dialog";
import { CheckIcon, FitIcon, MinusIcon, PlusIcon, RedoIcon, UndoIcon } from "../icons";
import { RangeRow } from "../range";
import { Segmented } from "../segmented";
import { Switch } from "../switch";
import { LIGHT_IDS, LIGHTS, lightSvg, MATERIAL_IDS, MATERIALS, materialSrc, svgUrl, wallStyle } from "@/lib/wall-look";
import { Chip } from "../chip";
import { useShine } from "./wall-light";
import { ArtNode, useImage } from "./art-node";
import { FramePicker } from "./frame-picker";
import { useAutosave } from "./use-autosave";
import { useHistory } from "./use-history";

type View = { x: number; y: number; scale: number };
type Size = { width: number; height: number };
const PADDING = 20;

function fitView(size: Size, wall: Size): View {
  const scale = Math.max(0.01, Math.min((size.width - PADDING * 2) / wall.width, (size.height - PADDING * 2) / wall.height));
  return { scale, x: (size.width - wall.width * scale) / 2, y: (size.height - wall.height * scale) / 2 };
}

export default function WallEditor({ id, initial, artworks }: { id: string; initial: Wall; artworks: ArtworkThumb[] }) {
  const router = useRouter();
  const { present: wall, commit, undo, redo, canUndo, canRedo } = useHistory(initial);
  const { status, flush } = useAutosave(id, wall);

  const [selected, setSelected] = useState<string | null>(null);
  const [panel, setPanel] = useState<"art" | "frame" | "wall">("art");
  const [notice, setNotice] = useState("");
  const [pendingSize, setPendingSize] = useState<Size | null>(null);
  const [leaving, setLeaving] = useState(false);

  const holder = useRef<HTMLDivElement>(null);
  const stage = useRef<Konva.Stage>(null);
  const transformer = useRef<Konva.Transformer>(null);
  const [size, setSize] = useState<Size | null>(null);
  const [zoomed, setZoomed] = useState<View | null>(null); // null이면 화면 맞춤
  const view = zoomed ?? (size ? fitView(size, wall) : { x: 0, y: 0, scale: 1 });

  const byId = useMemo(() => new Map(artworks.map((a) => [a.id, a])), [artworks]);
  const ratios = useMemo(() => new Map(artworks.map((a) => [a.id, a.imgHeight / a.imgWidth])), [artworks]);
  const hung = new Set(wall.items.map((i) => i.artworkId));
  const selection = selected && hung.has(selected) ? selected : null;
  const shine = useShine(wall.light);
  const lightUrl = useMemo(() => shine && svgUrl(lightSvg(wall, shine, ratios)), [wall, shine, ratios]);
  const lightImage = useImage(lightUrl);
  const texture = useImage(materialSrc(wall.material));
  const tile = MATERIALS[wall.material].tile;
  const grid = wall.mode === "grid" ? gridOf(wall) : null;

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setSize({ width, height });
    });
    observer.observe(holder.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  // 자유 모드에서 고른 그림에 크기·회전 손잡이를 붙인다
  useEffect(() => {
    const node = selection && stage.current?.findOne(`#${selection}`);
    transformer.current?.nodes(node ? [node] : []);
  }, [selection, wall.mode, wall.items, size]);

  const remove = useCallback((id: string) => {
    commit((w) => ({ ...w, items: w.items.filter((i) => i.artworkId !== id) }));
    setSelected(null);
  }, [commit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, dialog")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        (e.shiftKey ? redo : undo)();
      } else if (e.key === "Escape") setSelected(null);
      else if (selection && (e.key === "Delete" || e.key === "Backspace")) {
        e.preventDefault();
        remove(selection);
      } else if (selection && e.key.startsWith("Arrow")) {
        e.preventDefault();
        const item = wall.items.find((i) => i.artworkId === selection)!;
        const step = grid ? grid.cell + 1 : e.shiftKey ? 50 : 5;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        commit((w) => dropItem(w, selection, { x: item.x + dx, y: item.y + dy }, ratios), grid ? "" : `move:${selection}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selection, wall.items, grid, commit, ratios, remove, undo, redo]);

  const add = (id: string, at?: { x: number; y: number }) => {
    if (hung.has(id)) return;
    if (!addItem(wall, id, ratios, at)) return setNotice("빈칸이 없어요. 벽 설정에서 열 수를 늘리거나 벽을 키워 주세요.");
    commit((w) => addItem(w, id, ratios, at) ?? w);
    setSelected(id);
  };

  /** 화면 좌표를 벽 좌표로. 벽 밖이면 null. */
  const toWall = (clientX: number, clientY: number) => {
    const r = holder.current!.getBoundingClientRect();
    const x = (clientX - r.left - view.x) / view.scale;
    const y = (clientY - r.top - view.y) / view.scale;
    return x >= 0 && y >= 0 && x <= wall.width && y <= wall.height ? { x, y } : null;
  };

  // ---- 확대와 이동 ----
  const zoomAt = (point: { x: number; y: number }, factor: number, pan = { x: 0, y: 0 }) => {
    if (!size) return;
    const fit = fitView(size, wall).scale;
    const scale = Math.min(Math.max(fit * 6, 1.5), Math.max(fit, view.scale * factor));
    if (scale === fit) return setZoomed(null);
    const k = scale / view.scale;
    setZoomed({ scale, x: point.x - (point.x - view.x) * k + pan.x, y: point.y - (point.y - view.y) * k + pan.y });
  };
  const zoomCenter = (factor: number) => size && zoomAt({ x: size.width / 2, y: size.height / 2 }, factor);

  const pinch = useRef<{ x: number; y: number; distance: number } | null>(null);
  const onTouchMove = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const [a, b] = e.evt.touches;
    if (!a || !b) return;
    e.evt.preventDefault();
    const s = stage.current!;
    // 두 손가락이 닿으면 그림 끌기를 멈추고 확대로 바꾼다
    s.stopDrag();
    s.find(".art").forEach((n) => { if (n.isDragging()) n.stopDrag(); });
    const r = holder.current!.getBoundingClientRect();
    const now = {
      x: (a.clientX + b.clientX) / 2 - r.left, y: (a.clientY + b.clientY) / 2 - r.top,
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    };
    const before = pinch.current;
    pinch.current = now;
    if (before) zoomAt(before, now.distance / before.distance, { x: now.x - before.x, y: now.y - before.y });
  };

  // ---- 벽 크기 ----
  const resizeWall = (next: Size & { gridCols?: number }) => {
    const width = Math.min(10000, Math.max(500, Math.round(next.width) || 500));
    const height = Math.min(10000, Math.max(500, Math.round(next.height) || 500));
    if (width === wall.width && height === wall.height) return;
    const target = { ...wall, width, height };
    const follows = wall.mode === "grid" && isAligned(wall, ratios);
    if (!follows && wall.items.some((i) => isInside(i, wall, ratios.get(i.artworkId) ?? 1) && !isInside(i, target, ratios.get(i.artworkId) ?? 1))) {
      return setPendingSize({ width, height });
    }
    applySize({ width, height });
  };
  const applySize = (next: Size) => {
    commit((w) => changeSettings(w, next, ratios));
    setZoomed(null);
    setPendingSize(null);
  };

  const leave = async () => {
    setLeaving(true);
    if (await flush()) {
      router.replace(`/wall/${id}`, { transitionTypes: ["down"] });
      router.refresh();
    } else setLeaving(false);
  };

  const layer = (move: LayerMove) => selection && commit((w) => moveLayer(w, selection, move));
  const index = wall.items.findIndex((i) => i.artworkId === selection);
  const last = wall.items.length - 1;
  const preset = (Object.keys(PRESETS) as (keyof typeof PRESETS)[]).find((k) => PRESETS[k].width === wall.width && PRESETS[k].height === wall.height);

  const statusText = status === "error"
    ? <button className="press font-medium text-danger" onClick={flush}>저장하지 못했어요. 다시 시도</button>
    : status === "saving" ? "저장 중…" : "저장됨";
  const done = (className: string) => <button className={`btn-primary ${className}`} onClick={leave} disabled={leaving}>완료</button>;
  const tools = selection && [
    { name: "맨 앞", run: () => layer("front"), off: index === last }, { name: "앞으로", run: () => layer("forward"), off: index === last },
    { name: "뒤로", run: () => layer("backward"), off: index === 0 }, { name: "맨 뒤", run: () => layer("back"), off: index === 0 },
  ];
  const frame = wall.items[index]?.frame ?? null;
  const isCustomColor = !WALL_COLORS.some(([, hex]) => hex === wall.background);

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#ececed] md:flex-row">
      <header className="pointer-events-none absolute inset-x-4 top-[calc(1rem+env(safe-area-inset-top))] z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-2 md:right-81">
        <div className="glass pointer-events-auto flex justify-self-start rounded-full">
          <button className="press grid h-11 w-12 place-items-center disabled:opacity-35" aria-label="실행 취소" onClick={undo} disabled={!canUndo}><UndoIcon /></button>
          <button className="press grid h-11 w-12 place-items-center disabled:opacity-35" aria-label="다시 실행" onClick={redo} disabled={!canRedo}><RedoIcon /></button>
        </div>
        <div className="pointer-events-auto min-w-0 max-w-40 text-center md:max-w-80">
          <h1 className="truncate text-[1.0625rem] leading-5.5 font-semibold tracking-normal">{wall.title}</h1>
          <p role="status" className="truncate text-[0.8125rem] leading-4.5 text-muted">{statusText}</p>
        </div>
        {done("pointer-events-auto justify-self-end md:hidden")}
      </header>

      <div ref={holder} data-testid="stage" className="relative mt-[calc(4.25rem+env(safe-area-inset-top))] min-h-0 flex-1 touch-none overflow-hidden md:mt-16">
        {size && (
          <Stage
            ref={stage} width={size.width} height={size.height} x={view.x} y={view.y} scaleX={view.scale} scaleY={view.scale} draggable
            onDragEnd={(e) => { if (e.target === stage.current) setZoomed({ ...view, x: e.target.x(), y: e.target.y() }); }}
            onMouseDown={(e) => { if (!e.target.findAncestor(".art") && !e.target.findAncestor("Transformer")) setSelected(null); }}
            onTap={(e) => { if (!e.target.findAncestor(".art") && !e.target.findAncestor("Transformer")) setSelected(null); }}
            onWheel={(e) => {
              e.evt.preventDefault();
              const p = stage.current!.getPointerPosition();
              if (p) zoomAt(p, Math.exp(-e.evt.deltaY * (e.evt.ctrlKey ? 0.01 : 0.0015)));
            }}
            onTouchMove={onTouchMove} onTouchEnd={() => { pinch.current = null; }}
          >
            <Layer listening={false}>
              <Rect width={wall.width} height={wall.height} fill={wall.background} shadowColor="#000" cornerRadius={wall.width * 0.012} shadowOpacity={0.16} shadowBlur={40} shadowOffsetY={16} />
              {tile && texture && (
                <Rect
                  width={wall.width} height={wall.height} cornerRadius={wall.width * 0.012} fillPatternImage={texture}
                  fillPatternScaleX={tile[0] / texture.width} fillPatternScaleY={tile[1] / texture.height} perfectDrawEnabled={false}
                />
              )}
              {grid && Array.from({ length: grid.count }, (_, i) => {
                const c = grid.center(i);
                return (
                  <Rect
                    key={i} x={c.x - grid.cell / 2} y={c.y - grid.cell / 2} width={grid.cell} height={grid.cell} cornerRadius={grid.cell * 0.03}
                    fill="rgba(255,255,255,0.22)" stroke="rgba(60,70,66,0.22)" strokeWidth={1} strokeScaleEnabled={false}
                  />
                );
              })}
            </Layer>
            <Layer>
              {wall.items.map((item) => {
                const artwork = byId.get(item.artworkId);
                return artwork && (
                  <ArtNode
                    key={item.artworkId} item={item} artwork={artwork} pixelScale={view.scale * devicePixelRatio}
                    onSelect={() => setSelected(item.artworkId)}
                    onDrop={(at) => commit((w) => dropItem(w, item.artworkId, at, ratios))}
                    onTransform={(change) => commit((w) => ({ ...w, items: w.items.map((i) => (i.artworkId === item.artworkId ? { ...i, ...change } : i)) }))}
                  />
                );
              })}
            </Layer>
            <Layer listening={false}>
              {shine && lightImage && <KonvaImage image={lightImage} width={wall.width} height={wall.height} perfectDrawEnabled={false} />}
            </Layer>
            <Layer>
              <Transformer
                ref={transformer} keepRatio flipEnabled={false} resizeEnabled={wall.mode === "free"} rotateEnabled={wall.mode === "free"}
                enabledAnchors={["bottom-right"]} rotationSnaps={[0, 90, 180, 270]} rotationSnapTolerance={3}
                anchorSize={18} anchorCornerRadius={9} anchorStroke="#1f5c4a" anchorStrokeWidth={2} borderStroke="#1f5c4a" borderStrokeWidth={2} rotateAnchorOffset={28}
                anchorStyleFunc={(anchor) => { if (anchor.hasName("rotater")) anchor.setAttrs({ width: 24, height: 24, offsetX: 12, offsetY: 12, cornerRadius: 12, strokeWidth: 0, shadowColor: "#000", shadowOpacity: 0.25, shadowBlur: 8, shadowOffsetY: 2 }); }}
                boundBoxFunc={(prev, next) => (Math.abs(next.width) < 16 ? prev : next)}
              />
            </Layer>
          </Stage>
        )}
        <div className="glass absolute bottom-4 left-4 hidden w-13 flex-col rounded-full p-1 md:flex">
          <button className="press grid h-11 place-items-center" aria-label="확대" onClick={() => zoomCenter(1.5)}><PlusIcon className="size-4.5" /></button>
          <button className="press grid h-11 place-items-center" aria-label="축소" onClick={() => zoomCenter(1 / 1.5)}><MinusIcon /></button>
        </div>
        {zoomed && <button className="btn-round absolute right-4 bottom-4" aria-label="화면에 맞추기" onClick={() => setZoomed(null)}><FitIcon /></button>}
        {notice && <p role="alert" className="glass-dark absolute inset-x-4 bottom-4 mx-auto w-fit rounded-2xl px-4 py-2.5 text-center text-sm text-white">{notice}</p>}
      </div>

      {tools && panel !== "wall" && (
        <div role="toolbar" aria-label="고른 그림" className="glass mx-4 mt-1 grid h-11 shrink-0 animate-[pop_250ms_var(--ease-spring)] grid-cols-5 rounded-full bg-white/88 px-1.5 text-[0.9375rem] md:hidden">
          {tools.map((t) => <button key={t.name} className="press disabled:opacity-35" onClick={t.run} disabled={t.off}>{t.name}</button>)}
          <button className="press text-danger" aria-label="벽에서 내리기" onClick={() => remove(selection!)}>내리기</button>
        </div>
      )}

      <section
        aria-label="편집 도구"
        className="glass mx-2 mt-2 mb-[calc(0.5rem+env(safe-area-inset-bottom)*0.4)] shrink-0 rounded-[38px] bg-white/90 pt-3.5 md:m-3 md:ml-0 md:w-74 md:overflow-y-auto md:rounded-[26px] md:px-5 md:pb-5"
      >
        <div className="mx-6 mb-3.5 md:hidden">
          <Segmented label="편집 메뉴" value={panel} onChange={setPanel} options={[["art", "내 그림"], ["frame", "액자"], ["wall", "벽 설정"]]} />
        </div>
        <div className="mb-3.5 hidden items-center justify-between md:flex"><h2 className="text-xl font-bold">내 그림</h2>{done("min-h-10")}</div>
        <div className={panel === "art" ? "" : "hidden md:block"}>
          <Drawer artworks={artworks} hung={hung} selected={selection} onAdd={add} toWall={toWall} onSelectHung={setSelected} />
        </div>
        <div className={`pb-2 md:mt-6.5 md:pb-0 ${panel === "frame" ? "" : "hidden md:block"}`}>
          <h2 className="section-label hidden md:block">액자</h2>
          <FramePicker
            artwork={selection ? byId.get(selection) : undefined} value={frame}
            onChange={(next: FrameId | null) => commit((w) => setFrame(w, selection, next, ratios))}
            onApplyAll={() => commit((w) => setFrame(w, null, frame, ratios))} canApplyAll={wall.items.some((i) => i.frame !== frame)}
          />
        </div>
        {tools && (
          <div className="mt-6.5 hidden md:block">
            <h2 className="section-label">고른 그림</h2>
            <div className="grid grid-cols-2 overflow-hidden rounded-[18px] bg-fill text-[0.9375rem]">
              {tools.map((t) => <button key={t.name} className="press h-11 disabled:opacity-35" onClick={t.run} disabled={t.off}>{t.name}</button>)}
              <button className="press col-span-2 h-11 border-t border-black/10 text-danger" onClick={() => remove(selection!)}>벽에서 내리기</button>
            </div>
          </div>
        )}
        <div className={`no-scrollbar max-h-[34dvh] overflow-y-auto px-6 pb-5 md:mt-6.5 md:max-h-none md:overflow-visible md:p-0 ${panel === "wall" ? "" : "hidden md:block"}`}>
          <h2 className="section-label hidden md:block">벽</h2>
          <div className="divide-y divide-black/8">
            <Row label="이름"><TitleInput key={wall.title} value={wall.title} onCommit={(title) => commit((w) => (w.title === title ? w : { ...w, title }))} /></Row>
            <Row label="배치">
              <div className="w-42"><Segmented label="배치 방식" value={wall.mode} options={[["grid", "격자"], ["free", "자유"]]} onChange={(mode) => commit((w) => ({ ...w, mode }))} /></div>
            </Row>
            <Row label="벽 색">
              <div role="group" aria-label="벽 색" className="-mr-1 flex">
                {[...WALL_COLORS, ...(isCustomColor ? [["지금 색", wall.background] as const] : [])].map(([name, color]) => (
                  <button key={color} aria-label={`벽 색 ${name}`} aria-pressed={wall.background === color} onClick={() => commit((w) => ({ ...w, background: color }))} className="press grid h-11 w-10 place-items-center">
                    <Swatch color={color} active={wall.background === color} />
                  </button>
                ))}
              </div>
            </Row>
            <div role="group" aria-label="벽 재질" className="py-3">
              <p className="mb-2">재질</p>
              <div className="no-scrollbar -mx-6 flex gap-2.5 overflow-x-auto px-6 pb-1 md:mx-0 md:grid md:grid-cols-3 md:px-0.5">
                {MATERIAL_IDS.map((material) => (
                  <button key={material} aria-pressed={wall.material === material} onClick={() => commit((w) => ({ ...w, material }))} className="press w-19 shrink-0 text-center text-xs font-medium whitespace-nowrap md:w-full">
                    <span className={`mb-1.5 block h-14 rounded-xl shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.2)] ${wall.material === material ? "outline-2 outline-offset-1 outline-accent" : ""}`} style={wallStyle({ background: wall.background, material, width: 420, height: 310 })} />
                    <span className={wall.material === material ? "text-accent" : ""}>{MATERIALS[material].name}</span>
                  </button>
                ))}
              </div>
            </div>
            <div role="group" aria-label="조명" className="py-3">
              <p className="mb-2">조명</p>
              <div className="flex flex-wrap gap-2">{LIGHT_IDS.map((light) => <Chip key={light} active={wall.light === light} onClick={() => commit((w) => ({ ...w, light }))}>{LIGHTS[light]}</Chip>)}</div>
              {wall.light === "auto" && <p className="mt-2 text-sm text-muted">보는 사람의 시간에 맞춰 아침, 낮, 노을, 밤으로 바뀌어요.</p>}
            </div>
            {wall.mode === "grid" && (
              <>
                <RangeRow name="열 수" aria-label="열 수" min={1} max={12} value={wall.gridCols} onValue={(gridCols) => commit((w) => changeSettings(w, { gridCols }, ratios), "cols")} />
                <RangeRow name="마진" aria-label="마진" min={0} max={200} step={5} value={wall.gridMargin} onValue={(gridMargin) => commit((w) => changeSettings(w, { gridMargin }, ratios), "margin")} />
                <button className="btn-text w-full" disabled={!wall.items.length || isAligned(wall, ratios)} onClick={() => commit((w) => alignToGrid(w, ratios))}>격자로 정렬</button>
              </>
            )}
            <div className="py-3">
              <p className="mb-2">벽 크기</p>
              <div className="mb-2.5"><Segmented label="벽 크기" value={preset ?? ""} options={(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => [k as string, PRESETS[k].label] as const)} onChange={(k) => resizeWall(PRESETS[k as keyof typeof PRESETS])} /></div>
              <div className="flex items-center gap-2" key={`${wall.width}x${wall.height}`}>
                <SizeInput label="벽 가로" value={wall.width} onCommit={(width) => resizeWall({ width, height: wall.height })} />
                ×
                <SizeInput label="벽 세로" value={wall.height} onCommit={(height) => resizeWall({ width: wall.width, height })} />
              </div>
            </div>
            <Switch label="공개" hint={wall.isPublic ? "다른 사람도 볼 수 있어요" : "나만 볼 수 있어요"} checked={wall.isPublic} onChange={(isPublic) => commit((w) => ({ ...w, isPublic }))} />
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={pendingSize !== null} title="벽을 줄일까요?" confirm="줄이기"
        body="벽 밖으로 나가는 그림이 있어요. 줄이면 그 그림들을 벽 안쪽으로 옮깁니다."
        onConfirm={() => pendingSize && applySize(pendingSize)} onClose={() => setPendingSize(null)}
      />
    </div>
  );
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-h-13 items-center justify-between gap-3"><span className="shrink-0">{label}</span>{children}</div>
);

function TitleInput({ value, onCommit }: { value: string; onCommit: (v: string) => void }) {
  return (
    <input
      aria-label="전시 이름" className="h-10 min-w-0 flex-1 bg-transparent text-right text-base" maxLength={40} defaultValue={value}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      onBlur={(e) => {
        const next = e.target.value.trim();
        if (next) onCommit(next);
        else e.target.value = value; // 이름은 비울 수 없다
      }}
    />
  );
}

/** 입력을 마쳤을 때만 벽 크기에 반영한다. */
function SizeInput({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  return (
    <input
      type="number" inputMode="numeric" aria-label={label} className="input min-w-0 rounded-xl py-2 text-center" min={500} max={10000} defaultValue={value}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        // 막지 않으면 같은 Enter가 새로 뜬 확인창의 버튼까지 누른다
        e.preventDefault();
        e.currentTarget.blur();
      }}
      onBlur={(e) => {
        const next = Number(e.target.value);
        if (next) onCommit(next);
        // 적용되면 새 크기로 다시 그려지고, 취소하거나 범위를 벗어나면 원래 값이 보인다
        e.target.value = String(value);
      }}
    />
  );
}

type Ghost = { artwork: ArtworkThumb; x: number; y: number };

/** 내 그림 서랍. 탭하면 바로 걸리고, 위로 끌면 원하는 자리에 놓인다. */
function Drawer({ artworks, hung, selected, onAdd, toWall, onSelectHung }: {
  artworks: ArtworkThumb[]; hung: Set<string>; selected: string | null; onAdd: (id: string, at?: { x: number; y: number }) => void;
  toWall: (x: number, y: number) => { x: number; y: number } | null; onSelectHung: (id: string) => void;
}) {
  const press = useRef<{ id: string; x: number; y: number; dragging: boolean } | null>(null);
  const swallowClick = useRef(false);
  const [ghost, setGhost] = useState<Ghost | null>(null);

  const down = (artwork: ArtworkThumb, e: ReactPointerEvent) => {
    swallowClick.current = false;
    if (hung.has(artwork.id) || e.button !== 0) return;
    press.current = { id: artwork.id, x: e.clientX, y: e.clientY, dragging: false };
  };
  const move = (artwork: ArtworkThumb, e: ReactPointerEvent) => {
    const p = press.current;
    if (!p) return;
    if (!p.dragging) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return;
      p.dragging = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setGhost({ artwork, x: e.clientX, y: e.clientY });
  };
  const end = (e: ReactPointerEvent, cancelled: boolean) => {
    const p = press.current;
    press.current = null;
    setGhost(null);
    if (!p?.dragging) return;
    swallowClick.current = true;
    const at = cancelled ? null : toWall(e.clientX, e.clientY);
    if (at) onAdd(p.id, at);
  };

  if (!artworks.length) return <p className="py-6 text-center text-sm text-muted">먼저 그림을 올려 주세요.</p>;
  return (
    <>
      <ul className="no-scrollbar flex touch-pan-x gap-3 overflow-x-auto px-5 pt-0.5 pb-5 md:grid md:grid-cols-3 md:overflow-visible md:p-0" aria-label="내 그림">
        {artworks.map((artwork) => {
          const on = hung.has(artwork.id);
          return (
            <li key={artwork.id} className="shrink-0">
              <button
                className="press relative block w-17.5 touch-pan-x select-none md:w-full" aria-label={`${artwork.title || "제목 없는 그림"}${on ? " (걸려 있음)" : " 걸기"}`}
                onPointerDown={(e) => down(artwork, e)} onPointerMove={(e) => move(artwork, e)}
                onPointerUp={(e) => end(e, false)} onPointerCancel={(e) => end(e, true)} onContextMenu={(e) => e.preventDefault()}
                onClick={() => { if (swallowClick.current) swallowClick.current = false; else if (on) onSelectHung(artwork.id); else onAdd(artwork.id); }}
              >
                <ArtImage artwork={artwork} kind="thumb" crop className={`rounded-[3px] shadow-[0_2px_8px_rgb(40_34_24/0.14)] transition-opacity duration-300 ${on ? "opacity-45" : ""} ${selected === artwork.id ? "ring-2 ring-accent" : ""}`} />
                <span aria-hidden className={`absolute -right-1.25 -bottom-1.25 grid size-6 place-items-center rounded-full border-2 border-white bg-accent text-white transition-[scale,opacity] duration-300 ease-spring ${on ? "" : "scale-50 opacity-0"}`}><CheckIcon className="h-2.25 w-2.75" /></span>
              </button>
            </li>
          );
        })}
      </ul>
      {ghost && (
        <div aria-hidden className="pointer-events-none fixed z-50 w-24 -translate-1/2 rotate-2 shadow-2xl" style={{ left: ghost.x, top: ghost.y }}>
          <ArtImage artwork={ghost.artwork} kind="thumb" />
        </div>
      )}
    </>
  );
}
