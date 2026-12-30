import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EntryForm } from "@/components/entry-form";
import { getCurrentUser } from "@/lib/session";
import cat from "../../public/gate/cat.webp";
import leaves from "../../public/gate/leaves.webp";
import sunset from "../../public/gate/sunset.webp";

async function Entry() {
  if (await getCurrentUser()) redirect("/home");
  return <EntryForm />;
}

export default function EntryPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-[calc(1.75rem+env(safe-area-inset-bottom))]">
      <div aria-hidden className="relative mx-auto h-64 w-86 shrink-0">
        <Image src={leaves} alt="" preload className="absolute top-10 left-0 w-31 -rotate-9 shadow-[0_10px_26px_rgb(40_34_24/0.14)]" />
        <Image src={cat} alt="" preload className="absolute top-8 right-0 w-31 rotate-8 shadow-[0_10px_26px_rgb(40_34_24/0.14)]" />
        <Image src={sunset} alt="" preload className="absolute top-3 left-24 w-37.5 -rotate-1 shadow-[0_14px_34px_rgb(40_34_24/0.2)]" />
      </div>
      <h1 className="text-center text-[2.5rem] leading-12 font-extrabold">PAWS</h1>
      <Suspense fallback={<div className="h-40" />}>
        <Entry />
      </Suspense>
    </main>
  );
}
