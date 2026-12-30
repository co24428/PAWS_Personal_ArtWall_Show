import { BackIcon } from "../icons";

export const StepBack = ({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) => (
  <button type="button" className="btn-round" aria-label="이전" onClick={onClick} disabled={disabled}><BackIcon /></button>
);
