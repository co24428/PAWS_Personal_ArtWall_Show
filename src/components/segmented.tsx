"use client";

/** iOS식 선택 막대. 고른 항목으로 배경이 미끄러진다. */
export function Segmented<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void;
}) {
  const index = options.findIndex(([key]) => key === value);
  return (
    <div role="group" aria-label={label} className="relative flex rounded-full bg-fill p-1">
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-full bg-paper shadow-sm transition-transform duration-350 ease-ios"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map(([key, text]) => (
        <button
          key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}
          className={`press relative min-h-9 flex-1 rounded-full px-3 text-sm font-medium whitespace-nowrap ${key === value ? "text-ink" : "text-muted"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
