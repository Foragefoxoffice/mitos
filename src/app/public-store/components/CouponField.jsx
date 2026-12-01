import { Tag, X, Loader2 } from "lucide-react";

export default function CouponField({ code, setCode, appliedCode, loading, error, onApply, onRemove }) {
  if (appliedCode) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-green-700">
          <Tag className="w-4 h-4" /> {appliedCode} applied
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="flex items-center gap-1 text-xs font-medium text-green-700 hover:text-green-900"
        >
          <X className="w-3.5 h-3.5" /> Remove
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Coupon code"
          className={`flex-1 rounded-xl border px-3 py-2.5 text-sm outline-none ${
            error ? "border-red-400" : "border-line focus:ring-2 focus:ring-primary/40"
          }`}
        />
        <button
          type="button"
          onClick={() => onApply(code)}
          disabled={!code || loading}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-primary text-primary font-semibold text-sm px-4 py-2.5 disabled:opacity-40 hover:bg-primary-soft transition-colors"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Apply"}
        </button>
      </div>
      {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
    </div>
  );
}
