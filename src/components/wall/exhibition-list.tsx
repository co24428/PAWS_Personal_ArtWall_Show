"use client";

import Link from "next/link";
import { useState } from "react";
import type { Exhibition } from "@/lib/types";
import { Chip } from "../chip";
import { PlusIcon } from "../icons";
import { CreateWallButton } from "./create-wall-button";
import { WallPreview } from "./wall-preview";

type Group = { id: string | null; title: string; exhibitions: Exhibition[] };

/**
 * 라이브러리별로 묶은 전시 목록. 위의 칩에서 하나를 고르면 그 라이브러리의 전시만 보여 준다.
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
        <div role="group" aria-label="라이브러리" className="no-scrollbar -mx-4 mt-3.5 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip active={!selected} onClick={() => setPicked("all")}>전체</Chip>
          {groups.map((g) => <Chip key={g.id ?? "free"} active={g === selected} onClick={() => setPicked(g.id ?? "free")}>{g.title}</Chip>)}
        </div>
      )}
      {shown.map((group) => (
        <section key={group.id ?? "free"} aria-labelledby={`group-${group.id ?? "free"}`}>
          <h2 id={`group-${group.id ?? "free"}`} className="mt-6 mb-3 px-1 text-[1.375rem] leading-7 font-bold">
            {group.id ? <Link href={`/l/${group.id}`} transitionTypes={["push"]} className="press inline-block">{group.title}</Link> : group.title}
          </h2>
          <ExhibitionRow exhibitions={group.exhibitions} moving={moving} wrap={!!selected} createFrom={canEdit ? { id: group.id, title: group.title } : undefined} />
        </section>
      ))}
    </>
  );
}

const HEIGHT = 17.5; // rem

/** createFrom이 있으면 끝에 만들기 카드를 붙인다. id가 null이면 모든 그림. */
export function ExhibitionRow({ exhibitions, moving, wrap, createFrom }: {
  exhibitions: Exhibition[]; moving?: ReadonlyMap<string, ReadonlySet<string>>; wrap?: boolean; createFrom?: { id: string | null; title: string };
}) {
  return (
    <ul className={wrap ? "flex flex-wrap gap-x-3.5 gap-y-6" : "no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-5 pt-1 pb-6"}>
      {exhibitions.map((e) => {
        const ratio = e.wall.width / e.wall.height;
        return (
          // 납작한 벽도 화면을 넘지 않게 폭을 제한한다
          <li key={e.id} className="max-w-[min(82vw,31rem)] shrink-0" style={{ width: `${Math.max(7, HEIGHT * ratio)}rem` }}>
            <Link href={`/wall/${e.id}`} transitionTypes={["push"]} className="press-soft block" aria-label={`${e.title} 전시 보기`}>
              <span className="block" style={{ aspectRatio: ratio }}><WallPreview exhibition={e} moving={moving?.get(e.id)} /></span>
              <span className="mt-2.5 line-clamp-2 leading-snug font-semibold">{e.title}</span>
              <span className="block text-sm text-muted">{e.artworks.length}장{!e.isPublic && " · 비공개"}</span>
            </Link>
          </li>
        );
      })}
      {createFrom && (
        <li className="shrink-0">
          <CreateWallButton
            libraryId={createFrom.id} title={createFrom.id ? createFrom.title : undefined} style={{ height: `${HEIGHT}rem` }}
            className="press-soft flex w-39.5 flex-col items-center justify-center gap-2 rounded-[18px] bg-[rgb(118_118_128/0.09)] text-[0.9375rem] font-medium text-[#4f5a56]"
          >
            <PlusIcon className="size-6" />전시 만들기
          </CreateWallButton>
        </li>
      )}
    </ul>
  );
}
