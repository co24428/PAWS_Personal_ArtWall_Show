export function Avatar({ nickname, className }: { nickname: string; className: string }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full bg-accent font-semibold text-white ${className}`}>
      {[...nickname][0]}
    </span>
  );
}
