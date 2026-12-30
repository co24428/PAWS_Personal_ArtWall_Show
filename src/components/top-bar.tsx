import type { ReactNode } from "react";

/** 한 화면을 다 쓰는 단계의 위쪽 줄: 왼쪽 버튼, 가운데 제목, 오른쪽 버튼 */
export function TopBar({ left, title, right, dark }: { left: ReactNode; title: ReactNode; right?: ReactNode; dark?: boolean }) {
  return (
    <header
      className={`sticky top-0 z-10 -mx-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-4 ${dark ? "bg-[linear-gradient(#111_82%,transparent)]" : "bg-[linear-gradient(var(--color-wall)_82%,transparent)]"}`}
    >
      <div className="flex justify-start">{left}</div>
      <h1 className="text-center text-[1.0625rem] font-semibold tracking-normal">{title}</h1>
      <div className="flex justify-end">{right}</div>
    </header>
  );
}
