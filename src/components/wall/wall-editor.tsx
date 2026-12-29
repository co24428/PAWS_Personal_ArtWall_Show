"use client";

import Konva from "konva";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Layer, Rect, Stage, Transformer } from "react-konva";
import type { ArtworkThumb, Wall } from "@/lib/types";
import {
  addItem, alignToGrid, changeSettings, dropItem, gridOf, isAligned, isInside, moveLayer, PRESETS, WALL_COLORS, type LayerMove,
} from "@/lib/wall-layout";
import { ArtImage } from "../art-image";
import { Swatch } from "../border-picker";
import { ConfirmDialog } from "../confirm-dialog";
import { Segmented } from "../segmented";
import { Switch } from "../switch";
import { ArtNode } from "./art-node";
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
  const [panel, setPanel] = useState<"art" | "wall">("art");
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
      router.replace(`/wall/${id}`, { transitionTypes: ["pop"] });
      router.refresh();
    } else setLeaving(false);
  };

  const layer = (move: LayerMove) => selection && commit((w) => moveLayer(w, selection, move));
  const index = wall.items.findIndex((i) => i.artworkId === selection);
  const last = wall.items.length - 1;
  const preset = (Object.keys(PRESETS) as (keyof typeof PRESETS)[]).find((k) => PRESETS[k].width === wall.width && PRESETS[k].height === wall.height);

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-wall">
      <header className="bar z-10 flex items-center gap-1 border-b border-line px-2 pt-[env(safe-area-inset-top)]">
        <button className="press flex size-11 items-center justify-center disabled:opacity-30" aria-label="실행 취소" onClick={undo} disabled={!canUndo}><Icon d="M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6" /></button>
        <button className="press flex size-11 items-center justify-center disabled:opacity-30" aria-label="다시 실행" onClick={redo} disabled={!canRedo}><Icon d="m15 7 5 5-5 5M20 12H10a6 6 0 0 0-6 6" /></button>
        <p role="status" className="min-w-0 flex-1 text-center text-sm text-muted">
          {status === "error"
            ? <button className="press min-h-11 font-medium text-danger" onClick={flush}>저장하지 못했어요. 다시 시도</button>
            : status === "saving" ? "저장 중…" : "저장됨"}
        </p>
        <button className="btn-primary my-2 min-h-9 px-4 text-sm" onClick={leave} disabled={leaving}>완료</button>
      </header>

      <div ref={holder} data-testid="stage" className="relative min-h-0 flex-1 touch-none overflow-hidden">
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
              <Rect width={wall.width} height={wall.height} fill={wall.background} shadowColor="#000" shadowOpacity={0.18} shadowBlur={24} />
              {grid && Array.from({ length: grid.count }, (_, i) => {
                const c = grid.center(i);
                return (
                  <Rect
                    key={i} x={c.x - grid.cell / 2} y={c.y - grid.cell / 2} width={grid.cell} height={grid.cell} cornerRadius={grid.cell * 0.03}
                    stroke="#7d8783" strokeWidth={1} strokeScaleEnabled={false} dash={[4, 4]} opacity={0.55}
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
              <Transformer
                ref={transformer} keepRatio flipEnabled={false} resizeEnabled={wall.mode === "free"} rotateEnabled={wall.mode === "free"}
                enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]} rotationSnaps={[0, 90, 180, 270]}
                anchorSize={16} anchorCornerRadius={8} anchorStroke="#1f5c4d" borderStroke="#1f5c4d" borderStrokeWidth={2} rotateAnchorOffset={28}
                boundBoxFunc={(prev, next) => (Math.abs(next.width) < 16 ? prev : next)}
              />
            </Layer>
          </Stage>
        )}
        <div className="bar absolute top-3 right-3 flex flex-col rounded-full border border-line shadow-sm">
          <button className="press flex size-11 items-center justify-center" aria-label="확대" onClick={() => zoomCenter(1.5)}><Icon d="M12 6v12M6 12h12" /></button>
          <button className="press flex size-11 items-center justify-center" aria-label="축소" onClick={() => zoomCenter(1 / 1.5)}><Icon d="M6 12h12" /></button>
          <button className="press flex size-11 items-center justify-center disabled:opacity-30" aria-label="화면 맞춤" onClick={() => setZoomed(null)} disabled={!zoomed}><Icon d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></button>
        </div>
        {notice && <p role="alert" className="absolute inset-x-4 bottom-4 mx-auto w-fit rounded-2xl bg-ink px-4 py-2.5 text-center text-sm text-white shadow-lg">{notice}</p>}
      </div>

      {selection && panel === "art" && (
        <div role="toolbar" aria-label="고른 그림" className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-line bg-paper px-3 py-2 sm:justify-center">
          <Tool onClick={() => layer("front")} disabled={index === last}>맨 앞</Tool>
          <Tool onClick={() => layer("forward")} disabled={index === last}>앞으로</Tool>
          <Tool onClick={() => layer("backward")} disabled={index === 0}>뒤로</Tool>
          <Tool onClick={() => layer("back")} disabled={index === 0}>맨 뒤</Tool>
          <Tool onClick={() => remove(selection)} danger>벽에서 내리기</Tool>
        </div>
      )}

      <section className="border-t border-line bg-paper px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto mb-3 max-w-64">
            <Segmented label="편집 메뉴" value={panel} onChange={setPanel} options={[["art", "내 그림"], ["wall", "벽 설정"]]} />
          </div>
          {panel === "art" ? (
            <Drawer artworks={artworks} hung={hung} onAdd={add} toWall={toWall} onSelectHung={setSelected} />
          ) : (
            <div className="grid max-h-[34dvh] gap-x-10 gap-y-4 overflow-y-auto pb-1 sm:grid-cols-2">
              <div className="space-y-3 sm:col-span-2">
                <TitleInput key={wall.title} value={wall.title} onCommit={(title) => commit((w) => (w.title === title ? w : { ...w, title }))} />
                <Switch label="공개" hint={wall.isPublic ? "다른 사람도 볼 수 있어요" : "나만 볼 수 있어요"} checked={wall.isPublic} onChange={(isPublic) => commit((w) => ({ ...w, isPublic }))} />
              </div>
              <div className="space-y-3">
                <Segmented
                  label="배치 방식" value={wall.mode} options={[["grid", "격자"], ["free", "자유"]]}
                  onChange={(mode) => commit((w) => ({ ...w, mode }))}
                />
                {wall.mode === "grid" ? (
                  <>
                    <Slider name="열 수" min={1} max={12} value={wall.gridCols} onChange={(gridCols) => commit((w) => changeSettings(w, { gridCols }, ratios), "cols")} />
                    <Slider name="마진" min={0} max={200} step={5} value={wall.gridMargin} onChange={(gridMargin) => commit((w) => changeSettings(w, { gridMargin }, ratios), "margin")} />
                    <button className="btn-quiet w-full" disabled={!wall.items.length || isAligned(wall, ratios)} onClick={() => commit((w) => alignToGrid(w, ratios))}>격자로 정렬</button>
                  </>
                ) : (
                  <p className="text-sm text-muted">그림을 끌어 옮기고, 모서리로 크기를, 위쪽 점으로 회전을 조절하세요.</p>
                )}
              </div>
              <div className="space-y-3">
                <div role="group" aria-label="벽 크기" className="flex flex-wrap gap-1.5">
                  {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((key) => (
                    <Tool key={key} active={preset === key} onClick={() => resizeWall(PRESETS[key])}>{PRESETS[key].label}</Tool>
                  ))}
                </div>
                <div className="flex items-center gap-2" key={`${wall.width}x${wall.height}`}>
                  <SizeInput label="벽 가로" value={wall.width} onCommit={(width) => resizeWall({ width, height: wall.height })} />
                  ×
                  <SizeInput label="벽 세로" value={wall.height} onCommit={(height) => resizeWall({ width: wall.width, height })} />
                </div>
                <div role="group" aria-label="벽 색" className="flex flex-wrap">
                  {WALL_COLORS.map((color) => (
                    <button key={color} aria-label={`벽 색 ${color}`} aria-pressed={wall.background === color} onClick={() => commit((w) => ({ ...w, background: color }))} className="press flex size-11 items-center justify-center">
                      <Swatch color={color} active={wall.background === color} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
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

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
  );
}

function Tool({ active, danger, ...props }: { active?: boolean; danger?: boolean } & React.ComponentProps<"button">) {
  return (
    <button
      {...props} aria-pressed={active}
      className={`press min-h-10 shrink-0 rounded-full px-4 text-sm font-medium disabled:opacity-35 ${active ? "bg-accent text-white" : danger ? "bg-fill text-danger" : "bg-fill"}`}
    />
  );
}

function Slider({ name, value, onChange, ...range }: { name: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number }) {
  return (
    <label className="grid grid-cols-[3rem_1fr_2.5rem] items-center gap-3 text-sm font-medium">
      {name}
      <input type="range" {...range} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output className="text-right text-muted tabular-nums">{value}</output>
    </label>
  );
}

function TitleInput({ value, onCommit }: { value: string; onCommit: (v: string) => void }) {
  return (
    <input
      aria-label="전시 이름" className="input" maxLength={40} defaultValue={value}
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
      type="number" inputMode="numeric" aria-label={label} className="input min-w-0" min={500} max={10000} defaultValue={value}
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
function Drawer({ artworks, hung, onAdd, toWall, onSelectHung }: {
  artworks: ArtworkThumb[]; hung: Set<string>; onAdd: (id: string, at?: { x: number; y: number }) => void;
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
      <ul className="no-scrollbar -mx-4 flex touch-pan-x gap-2 overflow-x-auto px-4 pb-1" aria-label="내 그림">
        {artworks.map((artwork) => {
          const on = hung.has(artwork.id);
          return (
            <li key={artwork.id} className="shrink-0">
              <button
                className="press relative block w-20 touch-pan-x select-none" aria-label={`${artwork.title || "제목 없는 그림"}${on ? " (걸려 있음)" : " 걸기"}`}
                onPointerDown={(e) => down(artwork, e)} onPointerMove={(e) => move(artwork, e)}
                onPointerUp={(e) => end(e, false)} onPointerCancel={(e) => end(e, true)} onContextMenu={(e) => e.preventDefault()}
                onClick={() => { if (swallowClick.current) swallowClick.current = false; else if (on) onSelectHung(artwork.id); else onAdd(artwork.id); }}
              >
                <ArtImage artwork={artwork} kind="thumb" square className={`rounded-lg transition-opacity duration-300 ${on ? "opacity-35" : ""}`} />
                {on && <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">걸림</span>}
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
