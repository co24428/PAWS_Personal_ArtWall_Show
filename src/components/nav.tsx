"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { setPendingFiles } from "@/lib/client/pending-files";
import { STILL } from "@/lib/transitions";
import { PICK_HINT, PickFiles } from "./upload/pick-files";

type Tab = { href: string; label: string; icon: (on: boolean) => ReactNode };
const fill = (on: boolean) => (on ? "currentColor" : "none");

const TABS: Tab[] = [
  { href: "/home", label: "홈", icon: (on) => <path fill={fill(on)} d="M4.5 11.6L13 4.4l8.5 7.2V20a1.6 1.6 0 0 1-1.6 1.6H16v-6.2h-6v6.2H6.1A1.6 1.6 0 0 1 4.5 20z" /> },
  { href: "/me", label: "내 그림", icon: (on) => <g fill={fill(on)}><rect x="4.5" y="4.5" width="7" height="7" rx="1.8" /><rect x="14.5" y="4.5" width="7" height="7" rx="1.8" /><rect x="4.5" y="14.5" width="7" height="7" rx="1.8" /><rect x="14.5" y="14.5" width="7" height="7" rx="1.8" /></g> },
  { href: "/upload", label: "올리기", icon: () => <path strokeWidth="2.1" d="M13 5v16M5 13h16" /> },
  { href: "/wall", label: "전시", icon: (on) => <><path d="M8 9l5-5 5 5" /><rect x="4" y="9" width="18" height="13" rx="2" /><rect x="8.5" y="13" width="9" height="5" rx="1" fill={fill(on)} /></> },
];
const EXPLORE: Tab = { href: "/explore", label: "탐색", icon: () => <><circle cx="11.5" cy="11.5" r="7" /><path d="M17 17l5 5" /></> };

/** 한 화면을 다 쓰는 단계에서는 탭 바를 숨긴다. */
const isFullScreen = (path: string) => /^\/(upload|a\/|l\/new|(l|wall)\/[^/]+\/edit)/.test(path);

function Icon({ tab, on, bold }: { tab: Tab; on: boolean; bold?: boolean }) {
  return (
    <svg viewBox="0 0 26 26" className="size-6.5 md:size-6" fill="none" stroke="currentColor" strokeWidth={bold ? 2.3 : 1.9} strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      {tab.icon(on)}
    </svg>
  );
}

/** 다음 화면을 기다리는 동안 누른 탭이 먼저 반응한다. */
function TabContent({ tab, active }: { tab: Tab; active: boolean }) {
  const { pending } = useLinkStatus();
  const on = active || pending;
  return (
    <span className={`flex flex-col items-center gap-0.5 text-[0.6875rem] leading-[0.8125rem] font-semibold transition-colors md:flex-row md:gap-3 md:text-[0.9375rem] md:leading-normal ${on ? "text-accent" : "text-[#3a3a3c] md:font-normal"}`}>
      <Icon tab={tab} on={on} />
      {tab.label}
    </span>
  );
}

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const sheet = useRef<HTMLDialogElement>(null);
  const isAt = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const index = TABS.findIndex((t) => isAt(t.href));
  const exploring = isAt(EXPLORE.href);

  // iOS Safari는 터치 리스너가 있어야 :active 눌림 효과를 보여 준다
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);

  if (isFullScreen(pathname)) return null;
  // 넓은 화면에서는 탐색까지 다섯 줄이 한 목록이 된다
  const row = exploring ? TABS.length : index;
  return (
    <>
      <nav
        aria-label="주요 메뉴"
        className="md:[view-transition-name:app-nav] fixed inset-x-5.25 bottom-[calc(1.3125rem+env(safe-area-inset-bottom)*0.4)] z-10 mx-auto flex h-15.5 max-w-md gap-2.5 md:glass md:inset-y-3 md:right-auto md:left-3 md:mx-0 md:h-auto md:w-55 md:flex-col md:gap-0.5 md:rounded-[26px] md:px-3 md:py-6.5"
      >
        <p className="mb-4.5 hidden px-3 text-2xl font-extrabold md:block">PAWS</p>
        <ul className="relative grid flex-1 grid-cols-4 rounded-full p-1 glass [view-transition-name:app-nav] md:[view-transition-name:none] md:flex-none md:grid-cols-1 md:gap-0.5 md:rounded-none md:bg-transparent md:p-0 md:shadow-none md:backdrop-filter-none">
          <li
            aria-hidden role="presentation"
            className={`absolute top-1 left-1 h-13.5 w-[calc((100%-0.5rem)/4)] translate-x-(--x) rounded-full bg-[rgb(118_118_128/0.15)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.3,1.25,0.4,1)] md:top-0 md:left-0 md:h-11 md:w-full md:translate-x-0 md:translate-y-(--y) md:rounded-[14px] ${row < 0 ? "opacity-0" : exploring ? "opacity-0 md:opacity-100" : ""}`}
            style={{ "--x": `${Math.max(0, index) * 100}%`, "--y": `calc(${Math.max(0, row)} * 2.875rem)` } as React.CSSProperties}
          />
          {TABS.map((tab) => (
            <li key={tab.href} className="relative">
              {tab.href === "/upload" ? (
                <button aria-haspopup="dialog" onClick={() => sheet.current?.showModal()} className="press flex size-full items-center justify-center md:h-11 md:justify-start md:px-3">
                  <span className="flex flex-col items-center gap-0.5 text-[0.6875rem] leading-[0.8125rem] font-semibold text-[#3a3a3c] md:flex-row md:gap-3 md:text-[0.9375rem] md:font-normal"><Icon tab={tab} on={false} />{tab.label}</span>
                </button>
              ) : (
                <Link href={tab.href} aria-current={isAt(tab.href) ? "page" : undefined} className="press flex size-full items-center justify-center md:h-11 md:justify-start md:px-3">
                  <TabContent tab={tab} active={isAt(tab.href)} />
                </Link>
              )}
            </li>
          ))}
        </ul>
        <Link
          href={EXPLORE.href} transitionTypes={STILL} aria-label={EXPLORE.label} aria-current={exploring ? "page" : undefined}
          className={`press glass [view-transition-name:app-explore] md:[view-transition-name:none] grid size-15.5 shrink-0 place-items-center rounded-full md:flex md:h-11 md:w-full md:items-center md:gap-3 md:rounded-[14px] md:bg-transparent md:px-3 md:text-[0.9375rem] md:shadow-none md:backdrop-filter-none ${exploring ? "text-accent md:font-semibold" : "text-[#3a3a3c]"}`}
        >
          <Icon tab={EXPLORE} on={exploring} bold />
          <span className="hidden md:block">{EXPLORE.label}</span>
        </Link>
      </nav>

      <dialog ref={sheet} className="sheet" aria-labelledby="add-title" onClick={(e) => e.target === sheet.current && sheet.current?.close()}>
        <h2 id="add-title" className="text-[1.375rem] leading-7 font-bold">그림 올리기</h2>
        <p className="mt-1 mb-5 text-base text-[#5c5c61]">{PICK_HINT}</p>
        <PickFiles
          onPick={(files) => {
            if (!files.length) return;
            setPendingFiles(files);
            sheet.current?.close();
            router.push("/upload", { transitionTypes: ["up"] });
          }}
        />
      </dialog>
    </>
  );
}
