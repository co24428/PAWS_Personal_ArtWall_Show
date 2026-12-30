"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Segmented } from "./segmented";

/** 고른 탭을 주소에 남겨, 안쪽 화면을 보고 돌아와도 같은 탭이 열린다. */
export function ProfileTabs({ tabs }: { tabs: { key: string; label: string; content: ReactNode }[] }) {
  const pathname = usePathname();
  const requested = useSearchParams().get("tab");
  const [tab, setTab] = useState(() => (tabs.some((t) => t.key === requested) ? requested! : tabs[0].key));
  return (
    <>
      <div className="mx-auto mt-5.5 mb-4.5 max-w-md">
        <Segmented
          label="보기" value={tab} options={tabs.map((t) => [t.key, t.label] as const)}
          onChange={(next) => {
            setTab(next);
            window.history.replaceState(null, "", next === tabs[0].key ? pathname : `${pathname}?tab=${next}`);
          }}
        />
      </div>
      {tabs.find((t) => t.key === tab)?.content}
    </>
  );
}
