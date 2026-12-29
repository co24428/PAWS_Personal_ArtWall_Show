"use client";

import { useRouter } from "next/navigation";
import { STILL } from "@/lib/transitions";
import { BackIcon } from "./back-link";

/** 보던 목록의 스크롤 위치로 돌아간다. 링크로 바로 들어온 경우에는 탐색으로 간다. */
export function BackButton() {
  const router = useRouter();
  return (
    <button
      onClick={() => (window.history.length > 1 ? router.back() : router.push("/explore", { transitionTypes: STILL }))}
      className="press -ml-2 mb-2 inline-flex min-h-11 items-center gap-0.5 pr-3 font-medium text-accent"
    >
      <BackIcon />뒤로
    </button>
  );
}
