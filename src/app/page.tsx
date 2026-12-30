import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EntryForm } from "@/components/entry-form";
import { getCurrentUser } from "@/lib/session";

async function Entry() {
  if (await getCurrentUser()) redirect("/home");
  return <EntryForm />;
}

export default function EntryPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-12">
      <h1 className="text-4xl font-bold tracking-tight">PAWS</h1>
      <p className="mt-2 mb-10 text-muted">내 그림을 모으고, 나만의 아트월에 전시하세요.</p>
      <Suspense fallback={<div className="h-40" />}>
        <Entry />
      </Suspense>
    </main>
  );
}
