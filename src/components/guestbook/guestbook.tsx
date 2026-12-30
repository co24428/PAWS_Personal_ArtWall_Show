"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { eraseGuestbook, signGuestbook } from "@/app/actions";
import type { Doodle, GuestEntry } from "@/lib/types";
import { Avatar } from "../avatar";
import { ConfirmDialog } from "../confirm-dialog";
import { FormError } from "../form-error";
import { CloseIcon, PencilIcon } from "../icons";
import { DoodlePad } from "./doodle-pad";
import { DoodleView } from "./doodle-view";

const day = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" });

/** 전시에 남기는 한 줄이나 작은 낙서 */
export function Guestbook({ wallId, entries, viewerId }: { wallId: string; entries: GuestEntry[]; /** 내 공개 ID */ viewerId: string }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [body, setBody] = useState("");
  const [doodle, setDoodle] = useState<Doodle>([]);
  const [error, setError] = useState<string>();
  const [erasing, setErasing] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const send = (input: { body?: string; doodle?: Doodle }) => {
    if (busy) return;
    setError(undefined);
    startTransition(async () => {
      const result = await signGuestbook(wallId, input).catch(() => ({ error: "인터넷 연결을 확인하고 다시 남겨 주세요." }));
      if (result.error) return setError(result.error);
      if (input.body) setBody("");
      else {
        setDoodle([]);
        sheet.current?.close();
      }
    });
  };
  const erase = () => {
    const id = erasing;
    setErasing(null);
    if (id) startTransition(async () => setError((await eraseGuestbook(wallId, id).catch(() => ({ error: "지우지 못했어요. 다시 해 주세요." }))).error));
  };

  return (
    <section className="mx-auto mt-8 max-w-xl" aria-labelledby="guestbook">
      <h2 id="guestbook" className="mb-3 px-1 text-[1.375rem] leading-7 font-bold">방명록{entries.length > 0 && <span className="ml-1.5 text-base font-medium text-muted">{entries.length}</span>}</h2>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (body.trim()) send({ body }); }}>
        <div className="flex h-12 min-w-0 flex-1 items-center rounded-full bg-paper pr-1 shadow-[0_0_0_0.5px_rgb(0_0_0/0.08)] focus-within:outline-3 focus-within:outline-[#6fa593]">
          <input aria-label="한 줄 남기기" placeholder="한 줄 남기기" maxLength={60} value={body} onChange={(e) => setBody(e.target.value)} enterKeyHint="send" className="h-12 min-w-0 flex-1 bg-transparent pl-4.5 text-base outline-none placeholder:text-muted" />
          {body.trim() && <button className="btn-primary min-h-10 px-4 text-[0.9375rem]" disabled={busy}>남기기</button>}
        </div>
        <button type="button" onClick={() => { setError(undefined); sheet.current?.showModal(); }} aria-haspopup="dialog" className="press glass flex h-12 shrink-0 items-center gap-1.5 rounded-full px-4 font-medium text-accent"><PencilIcon />낙서</button>
      </form>
      <FormError message={error} />
      {entries.length ? (
        <ul className="mt-5 columns-2 gap-3 sm:columns-3">
          {entries.map((e) => (
            <li key={e.id} className="relative mb-3 break-inside-avoid rounded-2xl bg-paper p-3 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_4px_12px_rgb(40_34_24/0.06)]">
              {e.doodle ? <DoodleView doodle={e.doodle} label={`${e.person.nickname}의 낙서`} /> : <p className="pr-3 text-base leading-snug">{e.body}</p>}
              <div className="mt-2.5 flex items-center gap-1.5 text-[0.8125rem] text-muted">
                <Link href={e.person.publicId === viewerId ? "/me" : `/u/${e.person.publicId}`} transitionTypes={["push"]} className="flex min-w-0 items-center gap-1.5 text-ink">
                  <Avatar person={e.person} className="size-5.5 text-xs" /><span className="truncate font-medium">{e.person.nickname}</span>
                </Link>
                <span className="shrink-0">{day.format(new Date(e.createdAt))}</span>
              </div>
              {e.canDelete && <button aria-label={`${e.person.nickname}의 방명록 지우기`} onClick={() => setErasing(e.id)} className="press absolute top-0 right-0 grid size-10 place-items-center text-[#9a9a9f]"><CloseIcon className="size-3" /></button>}
            </li>
          ))}
        </ul>
      ) : <p className="mt-5 text-center text-base text-muted">아직 비어 있어요. 첫 줄을 남겨 보세요.</p>}

      <dialog ref={sheet} className="sheet" aria-labelledby="doodle-title" onClick={(e) => e.target === sheet.current && sheet.current?.close()}>
        <div className="mb-3.5 grid h-11 grid-cols-[1fr_auto_1fr] items-center">
          <button className="btn-text justify-self-start" onClick={() => sheet.current?.close()}>닫기</button>
          <h2 id="doodle-title" className="text-[1.0625rem] font-semibold tracking-normal">낙서 남기기</h2>
          <button className="btn-primary min-h-9 justify-self-end px-4" disabled={!doodle.length || busy} onClick={() => send({ doodle })}>{busy ? "남기는 중…" : "남기기"}</button>
        </div>
        <DoodlePad value={doodle} onChange={setDoodle} />
        <FormError message={error} />
      </dialog>
      <ConfirmDialog open={erasing !== null} title="이 방명록을 지울까요?" body="지우면 되돌릴 수 없어요." confirm="지우기" onConfirm={erase} onClose={() => setErasing(null)} />
    </section>
  );
}
