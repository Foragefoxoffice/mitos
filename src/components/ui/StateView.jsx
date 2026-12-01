import CommonLoader from "../commonLoader";

// One look for loading / empty / error states.
const TONE = {
  empty: "text-ink-muted",
  error: "text-red-600",
};

export default function StateView({ kind = "empty", icon, title, message, action, className = "" }) {
  if (kind === "loading") {
    return (
      <div className={`py-10 flex justify-center ${className}`}>
        <CommonLoader />
      </div>
    );
  }
  return (
    <div className={`py-12 px-4 text-center bg-surface rounded-xl border border-dashed border-line ${className}`} role={kind === "error" ? "alert" : undefined}>
      {icon && <div className={`text-3xl mb-3 flex justify-center ${TONE[kind] || TONE.empty}`}>{icon}</div>}
      {title && <p className={`font-semibold ${kind === "error" ? "text-red-700" : "text-ink"}`}>{title}</p>}
      {message && <p className="text-sm text-ink-muted mt-1 max-w-md mx-auto">{message}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}
