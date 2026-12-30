type IconProps = { className?: string };
const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const CloseIcon = ({ className = "size-4.5" }: IconProps) => <svg viewBox="0 0 18 18" className={className} strokeWidth="2.2" {...line}><path d="M3 3l12 12M15 3L3 15" /></svg>;
export const BackIcon = ({ className = "h-5 w-3" }: IconProps) => <svg viewBox="0 0 12 20" className={className} strokeWidth="2.4" {...line}><path d="M10 2L2 10l8 8" /></svg>;
export const PlusIcon = ({ className = "size-5" }: IconProps) => <svg viewBox="0 0 20 20" className={className} strokeWidth="2.2" {...line}><path d="M10 3v14M3 10h14" /></svg>;
export const MinusIcon = ({ className = "size-4.5" }: IconProps) => <svg viewBox="0 0 20 20" className={className} strokeWidth="2.2" {...line}><path d="M3 10h14" /></svg>;
export const FitIcon = ({ className = "size-4.5" }: IconProps) => <svg viewBox="0 0 20 20" className={className} strokeWidth="2" {...line}><path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4" /></svg>;
export const ExpandIcon = ({ className = "size-5" }: IconProps) => <svg viewBox="0 0 20 20" className={className} strokeWidth="2" {...line}><path d="M12 3h5v5M8 17H3v-5M17 3l-6 6M3 17l6-6" /></svg>;
export const FilterIcon = ({ className = "size-5.5" }: IconProps) => <svg viewBox="0 0 22 22" className={className} strokeWidth="2" {...line}><path d="M4 7h14M7 11.5h8M9.5 16h3" /></svg>;
export const CheckIcon = ({ className = "h-2.5 w-3" }: IconProps) => <svg viewBox="0 0 12 10" className={className} strokeWidth="2.2" {...line}><path d="M1.5 5.3l3 3 6-6.8" /></svg>;
export const UndoIcon = ({ className = "h-4.5 w-5" }: IconProps) => <svg viewBox="0 0 20 18" className={className} strokeWidth="2.1" {...line}><path d="M6.5 2L2 6.5 6.5 11M2.5 6.5H12a5 5 0 0 1 0 10H8" /></svg>;
export const RedoIcon = ({ className = "h-4.5 w-5" }: IconProps) => <svg viewBox="0 0 20 18" className={className} strokeWidth="2.1" {...line}><path d="M13.5 2L18 6.5 13.5 11M17.5 6.5H8a5 5 0 0 0 0 10h4" /></svg>;
export const ChevronIcon = ({ className = "h-3.75 w-2.25" }: IconProps) => <svg viewBox="0 0 9 15" className={className} strokeWidth="2.2" {...line}><path d="M1.5 1.5l6 6-6 6" /></svg>;
export const DownIcon = ({ className = "h-1.75 w-2.5" }: IconProps) => <svg viewBox="0 0 10 7" className={className} strokeWidth="1.9" {...line}><path d="M1 1.2l4 4 4-4" /></svg>;
export const SearchIcon = ({ className = "size-5" }: IconProps) => <svg viewBox="0 0 20 20" className={className} strokeWidth="2" {...line}><circle cx="8.6" cy="8.6" r="6" /><path d="M13.2 13.2L18 18" /></svg>;
export const MoreIcon = ({ className = "size-5.5" }: IconProps) => <svg viewBox="0 0 22 22" className={className} fill="currentColor" aria-hidden><circle cx="5" cy="11" r="1.9" /><circle cx="11" cy="11" r="1.9" /><circle cx="17" cy="11" r="1.9" /></svg>;
export const LockIcon = ({ className = "size-3.5" }: IconProps) => <svg viewBox="0 0 24 24" className={className} strokeWidth="2.2" {...line} aria-hidden={undefined} role="img" aria-label="나만 보기"><path d="M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11" /></svg>;
