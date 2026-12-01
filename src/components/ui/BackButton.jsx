import { HiArrowSmallLeft } from "react-icons/hi2";

// One Back button for the whole web app: white pill, thin border, purple
// arrow + label. iconOnly → round 36px button (tight headers, phones).
export default function BackButton({ onClick, label = "Back", iconOnly = false, className = "", ...rest }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={iconOnly ? label : undefined}
      className={`inline-flex items-center justify-center gap-1.5 shrink-0 rounded-full border border-line bg-surface
        text-primary font-semibold shadow-sm transition-colors hover:bg-primary-soft hover:border-primary/30
        focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40
        ${iconOnly ? "w-9 h-9" : "h-9 pl-2.5 pr-4 text-sm"} ${className}`}
      {...rest}
    >
      <HiArrowSmallLeft className="text-xl" />
      {!iconOnly && <span>{label}</span>}
    </button>
  );
}
