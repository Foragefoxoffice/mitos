// Label + control + hint/error, one style for every form field.
// Pass the input/select/textarea as children with the same `id`.
export const inputClass =
  "w-full px-3 py-2.5 rounded-xl border border-line bg-surface text-ink placeholder:text-ink-muted " +
  "focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary";

export default function Field({ label, hint, error, id, required = false, children, className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="block text-sm font-semibold text-ink mb-1.5">
          {label} {required && <span className="text-red-600">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}
