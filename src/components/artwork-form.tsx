"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateArtwork } from "@/app/actions";
import { clearGrids } from "@/lib/client/grid-cache";
import type { Artwork } from "@/lib/types";
import { ArtImage } from "./art-image";
import { BorderPicker } from "./border-picker";
import { FormError } from "./form-error";
import { InfoFields, type DraftInfo } from "./info-fields";

export function ArtworkForm({ artwork }: { artwork: Artwork }) {
  const router = useRouter();
  const [info, setInfo] = useState<DraftInfo>({
    title: artwork.title, description: artwork.description, subject: artwork.subject, media: artwork.media,
    sizeType: artwork.sizeType, widthMm: artwork.widthMm, heightMm: artwork.heightMm, isPublic: artwork.isPublic,
  });
  const [border, setBorder] = useState(artwork.border);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const save = async () => {
    if (!info.subject) return setError("대상을 골라 주세요.");
    setBusy(true);
    setError(undefined);
    const result = await updateArtwork(artwork.id, { ...info, subject: info.subject, border }).catch(() => ({ error: "저장하지 못했어요. 다시 시도해 주세요." }));
    if (!result.error) {
      clearGrids();
      // 수정 화면이 기록에 남지 않게 해서 "뒤로"가 원래 목록으로 이어지게 한다
      return router.back();
    }
    setError(result.error);
    setBusy(false);
  };
  return (
    <div className="space-y-7">
      <div className="mx-auto max-w-56"><ArtImage artwork={{ ...artwork, border }} kind="image" className="shadow-lg" /></div>
      <BorderPicker value={border} onChange={setBorder} />
      <InfoFields value={info} onChange={setInfo} />
      <FormError message={error} />
      <button className="btn-primary w-full" onClick={save} disabled={busy}>{busy ? "저장 중…" : "저장"}</button>
    </div>
  );
}
