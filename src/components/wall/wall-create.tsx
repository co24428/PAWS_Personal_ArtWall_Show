"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createWall } from "@/app/actions";
import { emptyWall } from "@/lib/wall-layout";
import { FormError } from "../form-error";

type Choice = { id: string | null; title: string; count: number };

/** 어떤 그림으로 전시할지 고르고 빈 벽을 만든 뒤 편집기로 간다. */
export function WallCreate({ choices, initial }: { choices: Choice[]; initial: string | null }) {
  const router = useRouter();
  const [picked, setPicked] = useState<string | null>(initial);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const choice = choices.find((c) => c.id === picked) ?? choices[0];
  const fallback = choice.id ? choice.title : "새 전시";

  const create = async () => {
    setBusy(true);
    setError(undefined);
    const preset = matchMedia("(min-width: 48rem)").matches ? "web" : "phone";
    const result = await createWall(choice.id, { ...emptyWall(preset), title: title.trim() || fallback })
      .catch(() => ({ error: "만들지 못했어요. 다시 시도해 주세요." }));
    if ("id" in result) return router.replace(`/wall/${result.id}/edit`, { transitionTypes: ["push"] });
    setError(result.error);
    setBusy(false);
  };

  return (
    <div className="space-y-7">
      <div>
        <label htmlFor="wall-title" className="label">이름</label>
        <input id="wall-title" className="input" maxLength={40} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={fallback} />
      </div>
      <div role="group" aria-label="걸 그림">
        <p className="label">어떤 그림을 걸까요?</p>
        <ul className="space-y-2">
          {choices.map((c) => (
            <li key={c.id ?? "all"}>
              <button
                aria-pressed={c === choice} disabled={!c.count} onClick={() => setPicked(c.id)}
                className={`press-soft flex w-full items-center justify-between rounded-2xl border-2 bg-paper px-4 py-3.5 text-left disabled:opacity-40 ${c === choice ? "border-accent" : "border-transparent"}`}
              >
                <span className="font-medium">{c.title}</span>
                <span className="text-sm text-muted">{c.count}장</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <FormError message={error} />
      <button className="btn-primary w-full" onClick={create} disabled={busy || !choice.count}>{busy ? "만드는 중…" : choice.count ? "만들고 그림 걸기" : "먼저 그림을 올려 주세요"}</button>
    </div>
  );
}
