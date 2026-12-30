"use client";

/** iOS식 선택 막대. 고른 항목으로 배경이 미끄러진다. value가 목록에 없으면 아무것도 고르지 않은 상태다. */
export function Segmented<T extends string>({ label, options, value, onChange, dark }: {
  label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; dark?: boolean;
}) {
  const index = options.findIndex(([key]) => key === value);
  return (
    <div role="group" aria-label={label} className={`relative flex rounded-full p-0.5 ${dark ? "h-10 bg-[rgb(118_118_128/0.36)]" : "h-9 bg-fill"}`}>
      <span
        aria-hidden
        className={`absolute inset-y-0.5 left-0.5 rounded-full transition-[transform,opacity] duration-350 ease-ios ${dark ? "bg-[rgb(150_150_156/0.75)]" : "bg-paper shadow-[0_1px_4px_rgb(0_0_0/0.12)]"} ${index < 0 ? "opacity-0" : ""}`}
        style={{ width: `calc((100% - 0.25rem) / ${options.length})`, transform: `translateX(${Math.max(0, index) * 100}%)` }}
      />
      {options.map(([key, text]) => (
        <button
          key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}
          className={`press relative min-w-0 flex-1 rounded-full px-1 whitespace-nowrap ${dark ? "text-[0.9375rem] font-medium" : `text-sm ${key === value ? "font-semibold" : "font-medium"}`}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
