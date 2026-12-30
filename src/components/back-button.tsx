"use client";

import { useRouter } from "next/navigation";
import { STILL } from "@/lib/transitions";
import { BackIcon, CloseIcon } from "./icons";

/** 보던 목록의 스크롤 위치로 돌아간다. 링크로 바로 들어온 경우에는 탐색으로 간다. */
export function BackButton({ close, dark }: { close?: boolean; dark?: boolean }) {
  const router = useRouter();
  return (
    <button
      type="button" aria-label={close ? "닫기" : "뒤로"} className={dark ? "press glass-dark grid size-11 place-items-center rounded-full" : "btn-round"}
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/explore", { transitionTypes: STILL }))}
    >
      {close ? <CloseIcon /> : <BackIcon />}
    </button>
  );
}
