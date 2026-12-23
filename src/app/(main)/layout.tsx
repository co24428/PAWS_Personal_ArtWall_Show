import { Suspense } from "react";
import { Nav } from "@/components/nav";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense>
        <Nav />
      </Suspense>
      <div className="pb-24 md:pb-8 md:pl-52">
        <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">{children}</main>
      </div>
    </>
  );
}
