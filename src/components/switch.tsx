export function Switch({ checked, onChange, label, hint }: {
  checked: boolean; onChange: (checked: boolean) => void; label: string; hint?: string;
}) {
  return (
    <label className="relative flex min-h-16 cursor-pointer items-center justify-between gap-3 py-2">
      <span>
        {label}
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className="relative h-7 w-15.5 shrink-0 rounded-full bg-[rgb(120_120_128/0.3)] transition-colors duration-250 peer-checked:bg-accent peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#6fa593] after:absolute after:top-0.5 after:left-0.5 after:h-6 after:w-9.5 after:rounded-full after:bg-white after:shadow-[0_2px_5px_rgb(0_0_0/0.18)] after:transition-transform after:duration-300 after:ease-spring peer-checked:after:translate-x-5" />
    </label>
  );
}
