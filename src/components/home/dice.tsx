"use client";

import { useCallback, useEffect, useRef } from "react";

type Vec = readonly [number, number, number];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scale = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec) => scale(a, 1 / Math.hypot(...a));

// ---- 정이십면체 ----
const PHI = (1 + Math.sqrt(5)) / 2;
const VERTICES: Vec[] = [-1, 1].flatMap((a) => [-PHI, PHI].flatMap((b): Vec[] => [[0, a, b], [a, b, 0], [b, 0, a]]));
type Face = { corners: [Vec, Vec, Vec]; center: Vec; normal: Vec; up: Vec; right: Vec; number: number };
const FACES: Face[] = [];
const ODD = [1, 13, 5, 9, 17, 3, 15, 7, 11, 19];
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) {
  const [a, b, c] = [VERTICES[i], VERTICES[j], VERTICES[k]];
  if ([minus(a, b), minus(b, c), minus(c, a)].some((e) => Math.abs(Math.hypot(...e) - 2) > 0.01)) continue;
  const center = scale([a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]], 1 / 3);
  const normal = unit(center);
  const up = unit(minus(a, center));
  // 실제 주사위처럼 마주 보는 면의 합이 21이 되게 번호를 매긴다
  const opposite = FACES.find((f) => dot(f.normal, normal) < -0.99);
  const number = opposite ? 21 - opposite.number : ODD[FACES.filter((f) => f.number % 2).length % 10];
  FACES.push({ corners: [a, b, c], center, normal, up, right: cross(up, normal), number });
}

/** axis를 축으로 angle만큼 돌린다. */
function turn(v: Vec, axis: Vec, angle: number): Vec {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const x = cross(axis, v);
  const k = dot(axis, v) * (1 - c);
  return [v[0] * c + x[0] * s + axis[0] * k, v[1] * c + x[1] * s + axis[1] * k, v[2] * c + x[2] * s + axis[2] * k];
}

const SIZE = 210;
const DURATION = 1700;
const LIGHT = unit([-0.35, 0.75, 0.75]);

function draw(ctx: CanvasRenderingContext2D, front: number, axis: Vec, angle: number, lift: number) {
  const f = FACES.find((x) => x.number === front)!;
  // 고른 면이 정면을 보고 숫자가 바로 서는 자세에서 angle만큼 더 돌아간 모습
  const pose = (v: Vec) => turn([dot(v, f.right), dot(v, f.up), dot(v, f.normal)], axis, angle);
  const unitSize = SIZE * 0.215;
  const project = (v: Vec) => {
    const k = unitSize / (1 - v[2] * 0.07);
    return [SIZE / 2 + v[0] * k, SIZE * 0.47 - lift - v[1] * k] as const;
  };
  ctx.clearRect(0, 0, SIZE, SIZE);
  const shadow = 1 - lift / 90;
  ctx.fillStyle = `rgba(30, 40, 36, ${0.2 * shadow})`;
  ctx.beginPath();
  ctx.ellipse(SIZE / 2, SIZE * 0.93, SIZE * 0.27 * (0.6 + shadow * 0.4), SIZE * 0.035, 0, 0, 7);
  ctx.fill();
  ctx.lineJoin = "round";
  for (const face of FACES) {
    const normal = pose(face.normal);
    if (normal[2] < 0.02) continue;
    const bright = Math.max(0, dot(normal, LIGHT));
    ctx.fillStyle = ctx.strokeStyle = `hsl(162 ${50 - bright * 8}% ${15 + bright * 21}%)`;
    ctx.beginPath();
    face.corners.forEach((c, i) => ctx[i ? "lineTo" : "moveTo"](...project(pose(c))));
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.stroke();
    const [x, y] = project(pose(face.center));
    const [r, u] = [pose(face.right), pose(face.up)];
    ctx.save();
    ctx.transform(r[0], -r[1], -u[0], u[1], x, y);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + normal[2] * 0.65})`;
    ctx.font = `700 ${unitSize * 0.62}px "Pretendard Variable", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(face.number), 0, 2);
    if (face.number === 6 || face.number === 9) ctx.fillRect(-unitSize * 0.16, unitSize * 0.3, unitSize * 0.32, 2);
    ctx.restore();
  }
}

/** 20면 주사위. roll이 바뀔 때마다 굴러서 face가 앞에 오게 멈춘다. */
export function Dice({ face, roll, onStop }: { face: number; /** 굴린 횟수 */ roll: number; onStop: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const paint = useCallback((axis: Vec, angle: number, lift: number) => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const ratio = Math.min(3, devicePixelRatio);
    if (el.width !== SIZE * ratio) el.width = el.height = SIZE * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(ctx, face, axis, angle, lift);
  }, [face]);
  const stopped = useRef(onStop);
  useEffect(() => { stopped.current = onStop; });

  useEffect(() => {
    const still = roll === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      paint([0, 1, 0], roll ? 0 : 0.18, 0);
      if (roll) stopped.current();
      return;
    }
    const axis = unit([Math.random() - 0.5, (Math.random() - 0.5) * 2, 0.35 + Math.random() * 0.4]);
    const start = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      const left = (1 - t) ** 3;
      // 두 번 튀어 오르며 잦아든다
      paint(axis, left * 17, Math.abs(Math.sin(t * Math.PI * 2.5)) * 46 * (1 - t) ** 1.6);
      if (t < 1) frame = requestAnimationFrame(loop);
      else stopped.current();
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [roll, paint]);

  return <canvas ref={canvas} aria-hidden style={{ width: SIZE, height: SIZE }} className="mx-auto block" />;
}
