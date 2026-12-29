"use client";

import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, useState, ViewTransition } from "react";
import { saveLibrary } from "@/app/actions";
import { CATEGORY_GROUPS, categoryName, isInCategory, parseCategory, type Category } from "@/lib/catalog";
import type { Library, MyArtwork } from "@/lib/types";
import { ArtImage } from "./art-image";
import { BackButton } from "./back-button";
import { FormError } from "./form-error";
import { Chip } from "./info-fields";
import { Notice } from "./notice";
import { Switch } from "./switch";

type Kind = "category" | "free";
const KINDS: { key: Kind; name: string; hint: string }[] = [
  { key: "category", name: "카테고리별", hint: "고른 카테고리의 그림만 모여요. 새 그림은 자동으로 담겨요" },
  { key: "free", name: "자유", hint: "내 그림을 모두 보고 골라요" },
];

/** library가 있으면 수정. 종류는 만들 때만 고르므로 바로 그림 고르기부터 시작한다. */
export function LibraryForm({ artworks, library }: { artworks: MyArtwork[]; library?: Library }) {
  const router = useRouter();
  const [step, setStep] = useState<"kind" | "pick">(library ? "pick" : "kind");
  const [kind, setKind] = useState<Kind | null>(null);
  const [picked, setPicked] = useState<Category | null>(library?.category ?? null);
  const [title, setTitle] = useState(library?.title ?? "");
  const [isPublic, setIsPublic] = useState(library?.isPublic ?? true);
  const [selected, setSelected] = useState(() => new Set(library?.artworks.map((a) => a.id)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const category = library || kind === "category" ? picked : null;
  const shown = category ? artworks.filter((a) => isInCategory(a, category)) : artworks;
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
      title: title.trim() || (category ? categoryName(category) : ""), isPublic, category, artworkIds: chosen.map((a) => a.id),
    }).catch(() => ({ error: "저장하지 못했어요. 다시 시도해 주세요." }));
    if ("error" in result) {
      setError(result.error);
      setBusy(false);
    } else if (library) router.back();
    else router.replace(`/l/${result.id}`, { transitionTypes: ["push"] });
  };

  return (
    <div className="mx-auto max-w-2xl">
      {step === "pick" && !library ? (
        <button className="btn-quiet mb-3" onClick={() => go("kind")}>종류 다시 고르기</button>
      ) : <BackButton />}
      <ViewTransition key={step} enter={{ push: "push", pop: "pop", default: "none" }} exit={{ push: "push", pop: "pop", default: "none" }} default="none">
        <div>
          {step === "kind" ? (
            <>
              <h1 className="mb-5 text-2xl font-bold">어떤 라이브러리를 만들까요?</h1>
              <div role="group" aria-label="종류" className="grid grid-cols-2 gap-3">
                {KINDS.map(({ key, name, hint }) => (
                  <button
                    key={key} aria-pressed={kind === key} onClick={() => setKind(key)}
                    className={`press rounded-2xl border-2 bg-paper p-4 text-left ${kind === key ? "border-accent" : "border-transparent"}`}
                  >
                    <span className="block text-lg font-semibold">{name}</span>
                    <span className="mt-1 block text-sm text-muted">{hint}</span>
                  </button>
                ))}
              </div>
              {kind === "category" && (
                <div className="mt-7 space-y-6">
                  {CATEGORY_GROUPS.map(({ key: group, label, options }) => (
                    <div key={group} role="group" aria-label={label}>
                      <p className="label">{label}</p>
                      <div className="flex flex-wrap gap-2">
                        {options.map(([value, name]) => {
                          const option = parseCategory(group, value)!;
                          const count = artworks.filter((a) => isInCategory(a, option)).length;
                          return (
                            <Chip
                              key={value} active={picked?.group === group && picked.value === value} disabled={!count}
                              onClick={() => setPicked(option)}
                            >{name} <span className="font-normal opacity-75">{count}</span></Chip>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <button className="btn-primary mt-8 w-full" disabled={!kind || (kind === "category" && !picked)} onClick={() => go("pick")}>다음</button>
            </>
          ) : (
            <>
              <h1 className="mb-5 text-2xl font-bold">{library ? "라이브러리 수정" : "그림 고르기"}</h1>
              <label htmlFor="library-title" className="label">이름</label>
              <input
                id="library-title" className="input" maxLength={40} value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder={category ? categoryName(category) : "예: 여름 스케치"}
              />
              <div className="mt-3">
                <Switch label="공개" hint={isPublic ? "다른 사람도 볼 수 있어요" : "나만 볼 수 있어요"} checked={isPublic} onChange={setIsPublic} />
              </div>
              {category && (
                <p className="mt-4 rounded-xl bg-fill px-4 py-3 text-sm">
                  앞으로 올리는 {categoryName(category)} 그림은 자동으로 담겨요. 여기서 뺀 그림은 다시 담기지 않아요.
                </p>
              )}
              {shown.length ? (
                <>
                  <div className="mt-5 mb-2 flex min-h-11 items-center justify-between">
                    <p className="font-medium">{category ? categoryName(category) : "모든 그림"} <span className="text-muted">{shown.length}장</span></p>
                    <button
                      className="press min-h-11 font-medium text-accent"
                      onClick={() => setSelected(all ? new Set() : new Set(shown.map((a) => a.id)))}
                    >{all ? "모두 해제" : "모두 선택"}</button>
                  </div>
                  <ul className="-mx-4 grid grid-cols-3 gap-0.5 sm:mx-0 sm:grid-cols-4 sm:gap-1.5">
                    {shown.map((artwork) => {
                      const on = selected.has(artwork.id);
                      return (
                        <li key={artwork.id}>
                          <button aria-pressed={on} onClick={() => toggle(artwork.id)} className="press-soft relative block w-full">
                            <ArtImage artwork={artwork} kind="thumb" square className={`transition-[scale,border-radius] duration-300 ease-ios ${on ? "scale-88 rounded-lg" : ""}`} />
                            <span aria-hidden className={`absolute right-2 bottom-2 flex size-6 items-center justify-center rounded-full border-2 border-white shadow transition-[scale,background-color] duration-400 ease-spring ${on ? "scale-110 bg-accent" : "bg-black/20"}`}>
                              {on && <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 5 5 9-11" /></svg>}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <div className="mt-6"><Notice title={category ? "이 카테고리의 그림이 없어요" : "먼저 그림을 올려 주세요"} /></div>
              )}
              <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-4 px-4 py-3 bar md:bottom-0 md:rounded-t-2xl">
                <FormError message={error} />
                <button className="btn-primary w-full" onClick={save} disabled={busy || !chosen.length}>
                  {busy ? "저장 중…" : chosen.length ? `${chosen.length}장 ${library ? "저장" : "담아 만들기"}` : "그림을 골라 주세요"}
                </button>
              </div>
            </>
          )}
        </div>
      </ViewTransition>
    </div>
  );
}
