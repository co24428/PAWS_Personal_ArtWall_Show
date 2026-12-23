"use client";

import { useState, type ReactNode } from "react";
import { Segmented } from "./segmented";

export function ProfileTabs({ artworks, wall }: { artworks: ReactNode; wall: ReactNode }) {
  const [tab, setTab] = useState<"artworks" | "wall">("artworks");
  return (
    <>
      <div className="mx-auto mb-5 max-w-64">
        <Segmented label="보기" value={tab} onChange={setTab} options={[["artworks", "그림"], ["wall", "전시"]]} />
      </div>
      {tab === "artworks" ? artworks : wall}
    </>
  );
}
