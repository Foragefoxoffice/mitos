import { HiArrowSmallLeft } from "react-icons/hi2";

// Page title row: optional back button, title + subtitle, actions on the right.
export default function PageHeader({ title, subtitle, onBack, actions, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 mb-5 ${className}`}>
      <div className="flex items-center gap-3 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="shrink-0 w-9 h-9 rounded-full bg-surface border border-line text-primary flex items-center justify-center hover:bg-primary-soft"
          >
            <HiArrowSmallLeft className="text-xl" />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-xl md:text-2xl font-bold text-ink truncate">{title}</h1>
          {subtitle && <p className="text-sm text-ink-muted mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
