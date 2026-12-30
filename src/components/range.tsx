import type { ComponentProps, CSSProperties } from "react";

type Props = Omit<ComponentProps<"input">, "type" | "value" | "min" | "max" | "onChange"> & { value: number; min: number; max: number; onValue: (value: number) => void };

/** 지나온 만큼 색이 차는 막대 */
export function Range({ value, min, max, onValue, style, ...rest }: Props) {
  const filled = { "--v": `${((value - min) / (max - min)) * 100}%`, ...style } as CSSProperties;
  return <input type="range" value={value} min={min} max={max} onChange={(e) => onValue(Number(e.target.value))} style={filled} {...rest} />;
}

/** 이름, 막대, 값이 한 줄에 놓인 설정 */
export function RangeRow({ name, ...props }: { name: string } & Omit<Props, "name">) {
  return (
    <label className="flex h-12 items-center gap-3 border-t border-line text-base">
      <span className="w-12 shrink-0">{name}</span>
      <Range {...props} />
      <output className="w-8 shrink-0 text-right text-[0.9375rem] text-muted tabular-nums">{props.value}</output>
    </label>
  );
}
