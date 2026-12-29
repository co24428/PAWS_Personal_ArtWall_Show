"use client";

import Link from "next/link";
import { useState } from "react";
import type { Exhibition } from "@/lib/types";
import { Chip } from "../info-fields";
import { WallPreview } from "./wall-preview";

type Group = { id: string | null; title: string; exhibitions: Exhibition[] };

/**
 * 라이브러리별로 묶은 전시 목록. 위의 칩에서 하나를 고르면 그 라이브러리의 전시만 크게 보여 준다.
 * canEdit이면 전시가 없는 라이브러리도 보여 주고 바로 만들 수 있게 한다.
 */
export function ExhibitionList({ exhibitions, libraries, canEdit }: {
  exhibitions: Exhibition[]; libraries: { id: string; title: string }[]; canEdit?: boolean;
}) {
  const [picked, setPicked] = useState<string>("all");
  // 볼 수 있는 그림이 없어 목록에 없는 라이브러리라도 전시가 있으면 묶음을 만든다
  const names = new Map([...libraries, ...exhibitions.flatMap((e) => e.library ?? [])].map((l) => [l.id, l.title]));
  const groups: Group[] = [
    { id: null, title: "모든 그림", exhibitions: exhibitions.filter((e) => !e.library) },
    ...[...names].map(([id, title]) => ({ id, title, exhibitions: exhibitions.filter((e) => e.library?.id === id) })),
  ].filter((g) => canEdit || g.exhibitions.length);
  // 고른 라이브러리가 사라졌으면 전체로 돌아간다
  const selected = groups.find((g) => (g.id ?? "free") === picked);
  const shown = selected ? [selected] : groups;

  // 이동 효과의 이름은 화면에서 하나뿐이어야 하므로, 여러 벽에 걸린 그림은 처음 나온 것만 움직인다
  const seen = new Set<string>();
  const moving = new Map(shown.flatMap((g) => g.exhibitions).map((e) => {
    const own = new Set(e.artworks.map((a) => a.id).filter((id) => !seen.has(id)));
    own.forEach((id) => seen.add(id));
    return [e.id, own] as const;
  }));

  return (
    <>
      {groups.length > 1 && (
        <div role="group" aria-label="라이브러리" className="no-scrollbar -mx-4 mb-6 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip active={!selected} onClick={() => setPicked("all")}>전체</Chip>
          {groups.map((g) => <Chip key={g.id ?? "free"} active={g === selected} onClick={() => setPicked(g.id ?? "free")}>{g.title}</Chip>)}
        </div>
      )}
      <div className="space-y-9">
        {shown.map((group) => (
          <section key={group.id ?? "free"} aria-labelledby={`group-${group.id ?? "free"}`}>
            <h2 id={`group-${group.id ?? "free"}`} className="mb-3 text-lg font-semibold">
              {group.id ? <Link href={`/l/${group.id}`} transitionTypes={["push"]} className="press inline-block">{group.title}</Link> : group.title}
              <span className="ml-1.5 font-normal text-muted">{group.exhibitions.length}</span>
            </h2>
            <ExhibitionRow exhibitions={group.exhibitions} moving={moving} large={!!selected} createFrom={canEdit ? group.id : undefined} />
          </section>
        ))}
      </div>
    </>
  );
}

/** createFrom이 undefined가 아니면 끝에 만들기 카드를 붙인다. null은 모든 그림. */
export function ExhibitionRow({ exhibitions, moving, large, createFrom }: {
  exhibitions: Exhibition[]; moving?: ReadonlyMap<string, ReadonlySet<string>>; large?: boolean; createFrom?: string | null;
}) {
  const height = large ? 18 : 12; // rem
  return (
    <ul className={large ? "flex flex-wrap gap-x-5 gap-y-7" : "no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:gap-y-7 sm:px-0"}>
      {exhibitions.map((e) => {
        const ratio = e.wall.width / e.wall.height;
        return (
          // 아주 납작하거나 긴 벽도 화면을 넘지 않게 폭을 제한한다
          <li key={e.id} className="max-w-[min(85vw,30rem)] shrink-0" style={{ width: `${Math.max(7, height * ratio)}rem` }}>
            <Link href={`/wall/${e.id}`} className="press-soft block" style={{ aspectRatio: ratio }} aria-label={`${e.title} 전시 보기`}>
              <WallPreview exhibition={e} moving={moving?.get(e.id)} />
            </Link>
            <p className="mt-2 line-clamp-2 leading-snug font-medium">{e.title}</p>
            <div className="mt-1 flex items-center justify-between gap-1">
              <p className="text-sm text-muted">{e.artworks.length}장{!e.isPublic && " · 비공개"}</p>
              {e.isMine && (
                <Link href={`/wall/${e.id}/edit`} transitionTypes={["push"]} aria-label={`${e.title} 수정`} className="press shrink-0 rounded-full bg-fill px-3.5 py-2 text-sm font-medium">수정</Link>
              )}
            </div>
          </li>
        );
      })}
      {createFrom !== undefined && (
        <li className="shrink-0">
          <Link
            href={createFrom ? `/wall/new?library=${createFrom}` : "/wall/new"} transitionTypes={["push"]}
            className="press-soft flex w-28 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line text-sm font-medium text-muted"
            style={{ height: exhibitions.length ? `${height}rem` : "7rem" }}
          >
            <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
            전시 만들기
          </Link>
        </li>
      )}
    </ul>
  );
}
