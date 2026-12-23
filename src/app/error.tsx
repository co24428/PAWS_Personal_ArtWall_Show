"use client";

export default function ErrorPage({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="mx-auto max-w-sm px-6 py-24 text-center">
      <h1 className="text-lg font-bold">화면을 불러오지 못했어요</h1>
      <p className="mt-1 text-muted">잠시 뒤에 다시 시도해 주세요.</p>
      <button className="btn-primary mt-6" onClick={retry}>다시 시도</button>
    </main>
  );
}
