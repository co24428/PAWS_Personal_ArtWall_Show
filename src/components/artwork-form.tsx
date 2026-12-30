"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { updateArtwork } from "@/app/actions";
import { clearGrids } from "@/lib/client/grid-cache";
import type { Artwork, ArtRef } from "@/lib/types";
import { ArtImage } from "./art-image";
import { BackButton } from "./back-button";
import { TopBar } from "./top-bar";
import { BorderPicker } from "./border-picker";
import { FormError } from "./form-error";
import { InfoFields, type DraftInfo } from "./info-fields";
import { RefPicker, releaseRefs, type RefDraft } from "./ref-picker";
import { saveErrorMessage, sendRefs, toArtRefs } from "./upload/send-images";

export function ArtworkForm({ artwork, refs: savedRefs }: { artwork: Artwork; refs: ArtRef[] }) {
  const router = useRouter();
  const [info, setInfo] = useState<DraftInfo>({
    title: artwork.title, description: artwork.description, subjects: artwork.subjects, media: artwork.media,
    sizeType: artwork.sizeType, widthMm: artwork.widthMm, heightMm: artwork.heightMm, isPublic: artwork.isPublic, refsPrivate: artwork.refsPrivate,
  });
  const [border, setBorder] = useState(artwork.border);
  const [refs, setRefs] = useState<RefDraft[]>(() => savedRefs.map((r) => ({ ...r, url: `/img/${artwork.id}/ref/${r.id}` })));
  const sent = useRef(new Set<string>());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const save = async () => {
    setBusy(true);
    setError(undefined);
    let result: { error?: string };
    try {
      await sendRefs(artwork.id, refs, sent.current);
      result = await updateArtwork(artwork.id, { ...info, border }, toArtRefs(refs));
    } catch (e) {
      result = { error: saveErrorMessage(e) };
    }
    if (!result.error) {
      releaseRefs(refs);
      clearGrids();
      // 수정 화면이 기록에 남지 않게 해서 "뒤로"가 원래 목록으로 이어지게 한다
      return router.back();
    }
    setError(result.error);
    setBusy(false);
  };
  return (
    <>
      <TopBar left={<BackButton />} title="정보 수정" right={<button className="btn-primary" onClick={save} disabled={busy}>{busy ? "저장 중…" : "저장"}</button>} />
      <FormError message={error} />
      <div className="space-y-6">
        <InfoFields value={info} onChange={setInfo} thumb={<ArtImage artwork={{ ...artwork, border }} kind="thumb" eager className="w-full" />} />
        <BorderPicker value={border} onChange={setBorder} />
        <RefPicker
          value={refs} onChange={setRefs} isPublic={info.isPublic}
          isPrivate={info.refsPrivate} onPrivateChange={(refsPrivate) => setInfo((prev) => ({ ...prev, refsPrivate }))}
        />
      </div>
    </>
  );
}
