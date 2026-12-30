"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { encode, resize, type Source } from "@/lib/client/image";
import { Warper } from "@/lib/client/warp";
import { fullCorners, initialCorners, NO_FILTERS, outputSize, rotateCorners, type Corners, type CropRatio, type EditParams, type Filters } from "@/lib/crop";
import type { Border } from "@/lib/types";
import { NO_BORDER } from "../border-picker";

const IMAGE_MAX = 2048;
const THUMB_MAX = 640;

export type ImageEdit = ReturnType<typeof useImageEdit>;

/** 크롭·보정·테두리 상태. 새로 올리기와 다시 편집이 함께 쓴다. */
export function useImageEdit() {
  const [source, setSource] = useState<Source | null>(null);
  const [corners, setCorners] = useState<Corners>(fullCorners);
  const [ratio, setRatio] = useState<CropRatio>("square");
  const [ratioChosen, setRatioChosen] = useState(false);
  const [turns, setTurns] = useState(0);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [border, setBorder] = useState<Border>(NO_BORDER);

  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url); }, [source]);

  // 편집하던 내용이 새로고침으로 사라지기 전에 브라우저가 한 번 묻는다
  useEffect(() => {
    if (!source) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [source]);

  /** 사진을 연다. params가 있으면 저장된 편집에서 이어 가고, filters만 있으면 보정값만 이어 쓴다. */
  const start = useCallback((next: Source, from: { params?: EditParams | null; filters?: Filters; border?: Border } = {}) => {
    const { params } = from;
    setSource(next);
    setCorners(params?.corners ?? initialCorners(next.canvas.width, next.canvas.height));
    setRatio(params?.ratio ?? "square");
    // 정사각형은 처음 기본값이라 직접 고른 것인지 알 수 없다. 모양을 고치면 자동 비율로 바뀌게 둔다.
    setRatioChosen(params?.ratio === "postcard");
    setTurns(params?.turns ?? 0);
    setFilters(params?.filters ?? from.filters ?? NO_FILTERS);
    setBorder(from.border ?? NO_BORDER);
  }, []);

  const moveCorners = (next: Corners, cornerMoved: boolean) => {
    setCorners(next);
    // 모양을 직접 잡기 시작하면 정사각형으로 펴서 찌그러지지 않게 자동 비율로 바꾼다
    if (cornerMoved && !ratioChosen) setRatio("auto");
  };
  const chooseRatio = (next: CropRatio) => {
    setRatio(next);
    setRatioChosen(true);
  };
  const resetCrop = () => {
    if (!source) return;
    setCorners(initialCorners(source.canvas.width, source.canvas.height));
    setRatio("square");
    setRatioChosen(false);
    setTurns(0);
  };
  const rotate = () => setTurns((t) => (t + 1) % 4);

  const output = useMemo(() => {
    if (!source) return null;
    const rotated = rotateCorners(corners, turns);
    return { corners: rotated, size: outputSize(rotated, source.canvas.width, source.canvas.height, ratio, IMAGE_MAX) };
  }, [source, corners, turns, ratio]);

  /** 저장할 완성본과 썸네일을 만든다. */
  const render = async () => {
    if (!source || !output) throw new Error("사진을 먼저 골라 주세요.");
    const warper = new Warper(source.canvas);
    try {
      const canvas = resize(warper.render(output.corners, output.size, filters), IMAGE_MAX);
      const params: EditParams = { corners, ratio, turns, filters };
      return {
        image: await encode(canvas), thumb: await encode(resize(canvas, THUMB_MAX)),
        imgWidth: canvas.width, imgHeight: canvas.height, params,
      };
    } finally {
      warper.dispose();
    }
  };

  /** 정보 입력 화면에 보여 줄 작은 미리보기 */
  const preview = () => {
    if (!source || !output) return "";
    const warper = new Warper(source.canvas);
    try {
      const scale = 360 / Math.max(output.size.width, output.size.height);
      const size = { width: Math.max(1, Math.round(output.size.width * scale)), height: Math.max(1, Math.round(output.size.height * scale)) };
      return warper.render(output.corners, size, filters).toDataURL("image/jpeg", 0.85);
    } finally {
      warper.dispose();
    }
  };

  return { source, corners, ratio, filters, border, output, start, moveCorners, chooseRatio, resetCrop, rotate, setFilters, setBorder, render, preview };
}
