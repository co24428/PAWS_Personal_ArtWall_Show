import { Suspense } from "react";
import { Nav } from "@/components/nav";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense>
        <Nav />
      </Suspense>
      <div className="md:pl-58">
        <main className="mx-auto min-h-dvh max-w-4xl px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] md:px-8 md:pt-6 md:pb-12">{children}</main>
      </div>
    </>
  );
}
