"use client";

import { fullCorners } from "@/lib/crop";
import { Segmented } from "../segmented";
import { CropEditor } from "./crop-editor";
import type { ImageEdit } from "./use-image-edit";

export function CropStep({ edit: { source, corners, ratio, moveCorners, chooseRatio, resetCrop } }: { edit: ImageEdit }) {
  if (!source) return null;
  return (
    <div className="space-y-5">
      <CropEditor source={source} corners={corners} onChange={moveCorners} />
      <p className="text-center text-sm text-muted">점 네 개를 그림 모서리에 맞춰 주세요.</p>
      <Segmented
        label="결과 비율" value={ratio} onChange={chooseRatio}
        options={[["square", "1:1"], ["auto", "집은 모양"], ["postcard", "엽서"]]}
      />
      <div className="flex justify-center gap-2">
        <button type="button" className="btn-quiet" onClick={() => moveCorners(fullCorners, true)}>사진 전체</button>
        <button type="button" className="btn-quiet" onClick={resetCrop}>처음으로</button>
      </div>
    </div>
  );
}
