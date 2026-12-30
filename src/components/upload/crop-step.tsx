"use client";

import type { ReactNode } from "react";
import { fullCorners } from "@/lib/crop";
import { Segmented } from "../segmented";
import { CropEditor } from "./crop-editor";
import type { ImageEdit } from "./use-image-edit";

/** 어두운 화면에서 그림만 잘라낸다. left는 아래 왼쪽에 놓는 버튼(다른 사진, 건너뛰기). */
export function CropStep({ edit: { source, corners, ratio, moveCorners, chooseRatio, resetCrop }, left }: { edit: ImageEdit; left?: ReactNode }) {
  if (!source) return null;
  return (
    <div className="mx-auto max-w-xl">
      <CropEditor source={source} corners={corners} onChange={moveCorners} />
      <p className="mb-6 text-center text-[0.9375rem] text-[#c7c7cc]">점 네 개를 그림 모서리에 맞춰 주세요</p>
      <Segmented
        dark label="결과 비율" value={ratio} onChange={chooseRatio}
        options={[["square", "1:1"], ["auto", "집은 모양"], ["postcard", "엽서"]]}
      />
      <div className="mt-6 flex justify-between">
        {left}
        <button type="button" className="press h-11 px-1.5" onClick={() => moveCorners(fullCorners, true)}>사진 전체</button>
        <button type="button" className="press h-11 px-1.5" onClick={resetCrop}>처음으로</button>
      </div>
    </div>
  );
}

/** 크롭 화면의 검은 바탕 */
export const DarkBackdrop = () => <div aria-hidden className="fixed inset-0 -z-10 bg-[#111]" />;
export const darkNext = "press inline-flex min-h-11 items-center rounded-full bg-white px-5 text-base font-semibold text-[#111] disabled:opacity-35";
