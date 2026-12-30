/** light는 회색 바탕 위에서 쓰는 흰 칩 */
export function Chip({ active, onClick, disabled, light, children }: { active: boolean; onClick: () => void; disabled?: boolean; light?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button" aria-pressed={active} onClick={onClick} disabled={disabled}
      className={`press min-h-9.5 shrink-0 rounded-full px-3.75 text-[0.9375rem] font-medium disabled:opacity-35 ${active ? "bg-accent text-white" : light ? "bg-paper" : "bg-fill"}`}
    >
      {children}
    </button>
  );
}
