"use client";

import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, useState } from "react";
import { saveLibrary } from "@/app/actions";
import { CATEGORY_GROUPS, categoriesName, hasCategories, matchesCategories, NO_CATEGORIES } from "@/lib/catalog";
import type { Library, MyArtwork } from "@/lib/types";
import { ArtImage } from "./art-image";
import { BackButton } from "./back-button";
import { CategoryChips } from "./category-chips";
import { FormError } from "./form-error";
import { BackIcon, CheckIcon } from "./icons";
import { Notice } from "./notice";
import { Switch } from "./switch";
import { TopBar } from "./top-bar";
import { StepView } from "./upload/step-view";

type Kind = "category" | "free";
const KINDS: { key: Kind; name: string; hint: string }[] = [
  { key: "category", name: "카테고리별", hint: "고른 카테고리만 모으고 새 그림은 자동으로 담겨요" },
  { key: "free", name: "자유", hint: "내 그림을 모두 보고 골라요" },
];

/** library가 있으면 수정. 종류는 만들 때만 고르므로 바로 그림 고르기부터 시작한다. */
export function LibraryForm({ artworks, library }: { artworks: MyArtwork[]; library?: Library }) {
  const router = useRouter();
  const [step, setStep] = useState<"kind" | "pick">(library ? "pick" : "kind");
  const [kind, setKind] = useState<Kind>("category");
  const [picked, setPicked] = useState(library?.categories ?? NO_CATEGORIES);
  const [title, setTitle] = useState(library?.title ?? "");
  const [isPublic, setIsPublic] = useState(library?.isPublic ?? true);
  const [selected, setSelected] = useState(() => new Set(library?.artworks.map((a) => a.id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const categories = library || kind === "category" ? picked : NO_CATEGORIES;
  const name = categoriesName(categories);
  const byCategory = hasCategories(categories);
  const shown = artworks.filter((a) => matchesCategories(a, categories));
  // 카테고리를 바꿔 화면에 없는 그림은 담지 않는다
  const chosen = shown.filter((a) => selected.has(a.id));
  const all = shown.length > 0 && chosen.length === shown.length;

  const go = (next: typeof step) => {
    setError(undefined);
    startTransition(() => {
      addTransitionType(next === "pick" ? "push" : "pop");
      setStep(next);
    });
    window.scrollTo({ top: 0 });
  };
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const save = async () => {
    setBusy(true);
    setError(undefined);
    const result = await saveLibrary(library?.id ?? null, {
      title: title.trim() || [...name].slice(0, 40).join(""), isPublic, categories, artworkIds: chosen.map((a) => a.id),
    }).catch(() => ({ error: "저장하지 못했어요. 다시 시도해 주세요." }));
    if ("error" in result) {
      setError(result.error);
      setBusy(false);
    } else if (library) router.back();
    else router.replace(`/l/${result.id}`, { transitionTypes: ["down"] });
  };

  return (
    <div className="mx-auto -mt-[calc(1rem+env(safe-area-inset-top))] max-w-2xl md:-mt-6">
      <TopBar
        left={step === "pick" && !library
          ? <button className="btn-round" aria-label="종류 다시 고르기" onClick={() => go("kind")}><BackIcon /></button>
          : <BackButton close />}
        title={library ? "라이브러리 수정" : step === "kind" ? "새 라이브러리" : "그림 고르기"}
        right={step === "kind"
          ? <button className="btn-primary" disabled={(kind === "category" && (!byCategory || !shown.length))} onClick={() => go("pick")}>다음</button>
          : <button className="btn-primary" disabled={busy || !chosen.length || (!title.trim() && !name)} onClick={save}>{busy ? "저장 중…" : library ? "저장" : "만들기"}</button>}
      />
      <StepView key={step}>
        {step === "kind" ? (
          <>
            <div role="group" aria-label="종류" className="card divide-y divide-line">
              {KINDS.map(({ key, name, hint }) => (
                <button key={key} aria-pressed={kind === key} onClick={() => setKind(key)} className="press-soft flex w-full items-center gap-3 px-4.5 py-3.5 text-left">
                  <span className="flex-1"><span className="block font-semibold">{name}</span><span className="block text-sm text-muted">{hint}</span></span>
                  <span className={`text-accent transition-opacity ${kind === key ? "" : "opacity-0"}`}><CheckIcon className="h-4 w-4.5" /></span>
                </button>
              ))}
            </div>
            {kind === "category" && (
              <>
                {CATEGORY_GROUPS.map(({ key, label, options }) => (
                  <div key={key} role="group" aria-label={label} className="mt-6">
                    <p className="section-label">{label}</p>
                    <div className="flex flex-wrap gap-2">
                      <CategoryChips
                        light groupKey={key} options={options} value={picked} onChange={setPicked}
                        count={(only) => artworks.filter((a) => matchesCategories(a, only)).length}
                      />
                    </div>
                  </div>
                ))}
                <p role="status" className="mt-4.5 px-1 text-sm text-muted">
                  {byCategory && <strong className="mr-1 font-semibold text-ink">{shown.length ? `${shown.length}장이 맞아요.` : "모두 맞는 그림이 없어요."}</strong>}
                  같은 줄에서는 하나만 맞아도 되고, 다른 줄까지 고르면 모두 맞아야 해요.
                </p>
              </>
            )}
          </>
        ) : (
          <>
            <div className="card divide-y divide-line px-4.5">
              <div className="flex h-13.5 items-center gap-4">
                <label htmlFor="library-title">이름</label>
                <input
                  id="library-title" className="h-10 min-w-0 flex-1 bg-transparent text-right text-base outline-none placeholder:text-muted" maxLength={40}
                  value={title} onChange={(e) => setTitle(e.target.value)} placeholder={name || "예: 여름 스케치"}
                />
              </div>
              <Switch label="공개" hint={isPublic ? "다른 사람도 볼 수 있어요" : "나만 볼 수 있어요"} checked={isPublic} onChange={setIsPublic} />
            </div>
            <FormError message={error} />
            {shown.length ? (
              <>
                <div className="mt-6 mb-3 flex items-center justify-between px-1">
                  <h2 className="text-xl font-bold" role="status">{chosen.length ? `${chosen.length}장 골랐어요` : "그림을 골라 주세요"}</h2>
                  <button className="btn-text min-h-8" onClick={() => setSelected(all ? new Set() : new Set(shown.map((a) => a.id)))}>{all ? "모두 해제" : "모두 선택"}</button>
                </div>
                <ul className="grid grid-cols-3 gap-3.5 sm:grid-cols-4">
                  {shown.map((artwork) => {
                    const on = selected.has(artwork.id);
                    return (
                      <li key={artwork.id}>
                        <button aria-pressed={on} onClick={() => toggle(artwork.id)} className="press-soft relative block w-full">
                          <ArtImage artwork={artwork} kind="thumb" crop className={`rounded-[3px] shadow-[0_4px_12px_rgb(40_34_24/0.12)] transition-[scale,opacity] duration-350 ease-spring ${on ? "scale-93" : "opacity-55"}`} />
                          <span aria-hidden className={`absolute right-0.5 bottom-0.5 grid size-6.5 place-items-center rounded-full border-2 border-white shadow-[0_1px_4px_rgb(0_0_0/0.2)] transition-colors ${on ? "bg-accent text-white" : "bg-[rgb(120_120_128/0.4)]"}`}>{on && <CheckIcon />}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {byCategory && <p className="mt-5 px-1 text-sm text-muted">앞으로 올리는 그림도 조건에 맞으면 자동으로 담겨요. 여기서 뺀 그림은 다시 담기지 않아요.</p>}
              </>
            ) : (
              <Notice title={byCategory ? "이 카테고리의 그림이 없어요" : "먼저 그림을 올려 주세요"} />
            )}
          </>
        )}
      </StepView>
    </div>
  );
}
