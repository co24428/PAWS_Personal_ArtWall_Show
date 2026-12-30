"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveRolledTopic } from "@/lib/client/rolled-topic";
import { diceOf, topicOfMonth, TOPICS } from "@/lib/topics";
import { Dice } from "./dice";

/** 이달의 주제와, 굴려서 그릴 거리를 받는 20면 주사위 */
export function TopicSheet({ open, month, topic, onPick, onClose }: {
  open: boolean; month: string; /** 지금 모아 보는 주제 */ topic: number | null; onPick: (topic: number | null) => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [face, setFace] = useState(20);
  const [roll, setRoll] = useState(0);
  const [rolling, setRolling] = useState(false);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);

  const theme = topicOfMonth(month);
  const drawn = diceOf(month)[face - 1];
  const throwDice = () => {
    // 같은 면이 바로 또 나오지 않게 한다
    let next = 1 + Math.floor(Math.random() * 19);
    if (roll && next >= face) next++;
    setFace(next);
    setRoll((r) => r + 1);
    setRolling(true);
  };
  const actions = (id: number) => (
    <div className="mt-3.5 grid grid-cols-2 gap-2">
      <button className="btn-quiet px-2" onClick={() => { onPick(topic === id ? null : id); ref.current?.close(); }}>{topic === id ? "모두 보기" : "그림 모아 보기"}</button>
      <Link href={`/upload?topic=${id}`} transitionTypes={["up"]} className="btn-primary px-2">이 주제로 올리기</Link>
    </div>
  );

  return (
    <dialog ref={ref} className="sheet" aria-label="주제" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <section className="rounded-3xl bg-[#e8efeb] p-4.5">
        <h2 className="text-[0.9375rem] font-semibold tracking-normal text-accent">{Number(month.slice(5))}월의 주제</h2>
        <p className="mt-0.5 text-[1.375rem] leading-7 font-bold">{TOPICS[theme]}</p>
        {actions(theme)}
      </section>
      <section className="mt-5" aria-labelledby="dice-title">
        <h2 id="dice-title" className="text-center text-[0.9375rem] font-semibold tracking-normal text-[#5c5c61]">뭘 그릴지 모르겠다면</h2>
        <button aria-label="주사위" tabIndex={-1} onClick={throwDice} disabled={rolling} className="mx-auto block"><Dice face={face} roll={roll} onStop={() => { setRolling(false); saveRolledTopic(drawn); }} /></button>
        <div className="flex min-h-14 items-center justify-center text-center" role="status">
          {rolling ? <span className="text-muted">데굴데굴…</span> : roll > 0
            ? <p className="animate-[pop_350ms_var(--ease-spring)] text-[1.375rem] leading-7 font-bold">{TOPICS[drawn]}</p>
            : <p className="text-base text-muted">주사위를 굴리면 스무 가지 중에서<br />그릴 거리를 하나 골라 드려요.</p>}
        </div>
        {roll > 0 && !rolling && actions(drawn)}
        <button className={roll > 0 ? "btn-text mt-1 w-full" : "btn-primary mt-3 w-full"} onClick={throwDice} disabled={rolling}>{roll > 0 ? "다시 굴리기" : "주사위 굴리기"}</button>
      </section>
    </dialog>
  );
}
