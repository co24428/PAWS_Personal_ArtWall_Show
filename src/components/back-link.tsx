import Link from "next/link";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} transitionTypes={["pop"]} className="press -ml-2 mb-2 inline-flex min-h-11 items-center gap-0.5 pr-3 font-medium text-accent">
      <BackIcon />
      {children}
    </Link>
  );
}

export function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m15 5-7 7 7 7" />
    </svg>
  );
}
