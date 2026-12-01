import { formatINR } from "../../../utils/cart";

export default function OrderSummary({ lines, originalAmount, discountAmount, finalAmount }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-ink-muted uppercase tracking-wide mb-4">Order summary</h2>

      <div className="space-y-3">
        {lines.map((line) => (
          <div key={line.key} className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-ink">{line.title}</p>
              {line.subtitle && <p className="text-xs text-ink-muted mt-0.5">{line.subtitle}</p>}
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-semibold text-ink">{formatINR(line.price)}</p>
              {line.mrp > line.price && (
                <p className="text-xs text-ink-muted line-through">{formatINR(line.mrp)}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-line space-y-2">
        <div className="flex justify-between text-sm text-ink-muted">
          <span>Subtotal</span>
          <span>{formatINR(originalAmount)}</span>
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-sm text-green-600 font-medium">
            <span>Discount</span>
            <span>&minus;{formatINR(discountAmount)}</span>
          </div>
        )}
        <div className="flex justify-between items-baseline pt-2">
          <span className="text-base font-semibold text-ink">Total</span>
          <span className="text-3xl font-bold text-primary tracking-tight">{formatINR(finalAmount)}</span>
        </div>
      </div>
    </div>
  );
}
