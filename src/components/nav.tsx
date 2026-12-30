"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { STILL } from "@/lib/transitions";

const items: { href: string; label: string; icon: ReactNode }[] = [
  { href: "/home", label: "홈", icon: <path d="M4 11 12 4l8 7v9h-5.5v-6h-5v6H4z" /> },
  { href: "/me", label: "내 그림", icon: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /> },
  { href: "/upload", label: "올리기", icon: <path d="M12 5v14M5 12h14" /> },
  { href: "/wall", label: "전시", icon: <path d="M12 3 7 8M12 3l5 5M4 8h16v12H4zM8 12h8v4H8z" /> },
  { href: "/explore", label: "탐색", icon: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4 4" /> },
];

/** 다음 화면을 기다리는 동안 누른 탭이 먼저 반응한다. */
function TabContent({ active, label, icon }: { active: boolean; label: string; icon: ReactNode }) {
  const { pending } = useLinkStatus();
  const on = active || pending;
  return (
    <span className={`flex flex-col items-center gap-0.5 transition-colors md:flex-row md:gap-3 ${on ? "font-bold text-accent" : "text-muted"}`}>
      <svg viewBox="0 0 24 24" className={`size-6 transition-transform duration-500 ease-spring ${on ? "scale-112" : ""}`} fill="none" stroke="currentColor" strokeWidth={on ? 2.2 : 1.6} strokeLinejoin="round" strokeLinecap="round" aria-hidden>
        {icon}
      </svg>
      {label}
    </span>
  );
}

export function Nav() {
  const pathname = usePathname();
  const index = items.findIndex(({ href }) => pathname === href || pathname.startsWith(`${href}/`));

  // iOS Safari는 터치 리스너가 있어야 :active 눌림 효과를 보여 준다
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);

  return (
    <nav
      aria-label="주요 메뉴" style={{ viewTransitionName: "app-nav" }}
      className="bar fixed inset-x-0 bottom-0 z-10 border-t border-line pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-52 md:border-t-0 md:border-r md:px-3 md:py-8"
    >
      <p className="mb-8 hidden px-3 text-2xl font-bold tracking-tight md:block">PAWS</p>
      <ul className="relative flex md:flex-col">
        {index >= 0 && (
          <li
            aria-hidden role="presentation"
            className="absolute inset-x-0 top-0 hidden h-12 rounded-xl bg-fill transition-transform duration-400 ease-ios md:block"
            style={{ transform: `translateY(${index * 100}%)` }}
          />
        )}
        {items.map(({ href, label, icon }, i) => (
          <li key={href} className="flex-1">
            <Link
              href={href} transitionTypes={href === "/explore" ? STILL : undefined} aria-current={i === index ? "page" : undefined}
              className="press relative flex h-14 items-center justify-center text-xs md:h-12 md:justify-start md:px-3 md:text-base"
            >
              <TabContent active={i === index} label={label} icon={icon} />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
