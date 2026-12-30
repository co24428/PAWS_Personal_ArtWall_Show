import Link from "next/link";
import { Fragment } from "react";
import { MEDIA, SIZES, SUBJECTS } from "@/lib/catalog";
import { STILL } from "@/lib/transitions";
import { TOPICS } from "@/lib/topics";
import type { Artwork, ArtRef, Reactions } from "@/lib/types";
import { Avatar } from "./avatar";
import { ReactionBar } from "./reaction-bar";
import { RefButton, StepButton } from "./photo-stack";

type Item = Pick<Artwork, "id" | "rev" | "imgWidth" | "imgHeight" | "topic" | "title" | "subjects" | "media" | "sizeType" | "widthMm" | "heightMm" | "createdAt" | "owner" | "refsPrivate"> & { isMine: boolean; refs: ArtRef[]; steps: ArtRef[] };

/** 크게 본 그림 아래의 제목, 레퍼런스, 작가, 반응 */
export function ArtInfo({ item, reactions, onReactions, refresh, heading: Heading = "h2" }: {
  item: Item; reactions: Reactions; onReactions?: (r: Reactions) => void; refresh?: boolean; heading?: "h1" | "h2";
}) {
  const { owner, sizeType } = item;
  const tags = [
    item.subjects.map((v) => [`subject=${v}`, SUBJECTS[v]]),
    item.media.map((v) => [`medium=${v}`, MEDIA[v]]),
    sizeType ? [[`size=${sizeType}`, sizeType === "custom" ? `${item.widthMm}×${item.heightMm}mm` : SIZES[sizeType].label]] : [],
  ].filter((group) => group.length);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <Heading className="text-[1.625rem] leading-8 font-bold">{item.title || "제목 없는 그림"}</Heading>
          <p className="mt-0.5 text-[0.9375rem] text-muted">
            {tags.map((group, i) => (
              <Fragment key={i}>
                {i > 0 && " · "}
                {group.map(([query, name], j) => <Fragment key={query}>{j > 0 && ", "}<Link href={`/explore?${query}`} transitionTypes={STILL} className="-my-2 inline-block py-2">{name}</Link></Fragment>)}
              </Fragment>
            ))}
          </p>
          {item.topic !== null && (
            <Link href={`/home?topic=${item.topic}`} transitionTypes={STILL} className="-mb-2 inline-block py-2 text-[0.9375rem] text-accent">주제 · {TOPICS[item.topic]}</Link>
          )}
        </div>
        <StepButton artwork={item} steps={item.steps} />
        <RefButton artworkId={item.id} refs={item.refs} isPrivate={item.refsPrivate} />
      </div>
      <Link href={item.isMine ? "/me" : `/u/${owner.publicId}`} transitionTypes={["push"]} aria-label={`${owner.nickname} 페이지`} className="press-soft flex min-h-11 items-center gap-3">
        <Avatar person={owner} className="size-11" />
        <span className="min-w-0 flex-1 leading-5">
          <span className="block truncate font-semibold">{owner.nickname}</span>
          <span className="block truncate text-sm text-muted">@{owner.publicId}</span>
        </span>
        <span className="shrink-0 text-sm text-muted">
          {new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "Asia/Seoul" }).format(new Date(item.createdAt))}
        </span>
      </Link>
      <ReactionBar artworkId={item.id} initial={reactions} isMine={item.isMine} onChange={onReactions} refresh={refresh} />
    </div>
  );
}
