export function Switch({ checked, onChange, label, hint }: {
  checked: boolean; onChange: (checked: boolean) => void; label: string; hint?: string;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="font-medium">{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className="relative h-[31px] w-[51px] shrink-0 rounded-full bg-[#c6cbc7] transition-colors duration-250 peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent after:absolute after:top-0.5 after:left-0.5 after:size-[27px] after:rounded-full after:bg-white after:shadow-md after:transition-transform after:duration-350 after:ease-ios peer-checked:after:translate-x-5" />
    </label>
  );
}
