import { DOODLE, DOODLE_COLORS, DOODLE_WIDTHS, strokePath } from "@/lib/doodle";
import type { Doodle } from "@/lib/types";

export function DoodleView({ doodle, label }: { doodle: Doodle; label?: string }) {
  return (
    <svg viewBox={`0 0 ${DOODLE.width} ${DOODLE.height}`} className="block w-full" fill="none" strokeLinecap="round" strokeLinejoin="round" role={label ? "img" : undefined} aria-label={label} aria-hidden={!label}>
      {doodle.map((s, i) => <path key={i} d={strokePath(s.p)} stroke={DOODLE_COLORS[s.c]} strokeWidth={DOODLE_WIDTHS[s.w]} />)}
    </svg>
  );
}
