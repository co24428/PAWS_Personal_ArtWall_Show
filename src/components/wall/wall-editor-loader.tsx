"use client";

import dynamic from "next/dynamic";

/** 캔버스는 브라우저에서만 그릴 수 있다. */
export const WallEditorLoader = dynamic(() => import("./wall-editor"), {
  ssr: false,
  loading: () => <p role="status" className="p-10 text-center text-muted">아트월을 여는 중…</p>,
});
