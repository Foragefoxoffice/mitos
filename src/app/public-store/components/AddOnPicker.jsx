import { Check, Layers } from "lucide-react";
import { formatINR } from "../../../utils/cart";

// "Add test series" on checkout when a NEET plan is in the cart — the app's
// TestSeriesUpsellScreen: pick any number of series, OR the all-series bundle
// (exclusive). The coupon then applies to the whole order.
export default function AddOnPicker({ catalog, addOns, onToggle, disabled = false }) {
  const packages = catalog?.packages || [];
  const bundle = catalog?.bundle || null;
  if (!packages.length && !bundle) return null;

  const allPrice = packages.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
  const bundleSaves = bundle ? Math.max(0, allPrice - Number(bundle.price || 0)) : 0;

  const Row = ({ selected, onClick, title, subtitle, price, mrp, highlight = false }) => (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={`w-full text-left rounded-xl border p-3.5 flex items-center gap-3 transition disabled:opacity-60 ${
        selected ? "border-primary bg-primary-soft" : "border-line bg-surface hover:border-primary/40"
      }`}
    >
      <span className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
        selected ? "bg-primary border-primary text-white" : "border-line bg-surface"}`}>
        {selected && <Check className="w-3.5 h-3.5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          {highlight && <Layers className="w-4 h-4 text-primary shrink-0" />}
          <span className="font-semibold text-ink truncate">{title}</span>
        </span>
        {subtitle && <span className="block text-xs text-ink-muted mt-0.5">{subtitle}</span>}
      </span>
      <span className="text-right shrink-0">
        <span className="block font-bold text-ink">{formatINR(price)}</span>
        {Number(mrp) > Number(price) && <span className="block text-xs text-ink-muted line-through">{formatINR(mrp)}</span>}
      </span>
    </button>
  );

  return (
    <div className="space-y-2.5">
      {bundle && (
        <Row
          highlight
          selected={addOns.bundle}
          onClick={() => onToggle("bundle")}
          title={bundle.title || "All test series bundle"}
          subtitle={bundleSaves > 0 ? `Every test series · save ${formatINR(bundleSaves)} vs buying each` : "Every test series"}
          price={bundle.price}
          mrp={bundle.mrp}
        />
      )}
      {packages.map((p) => (
        <Row
          key={p.id}
          selected={addOns.packageIds.includes(p.id)}
          onClick={() => onToggle(p.id)}
          title={p.title}
          subtitle={p.testCount ? `${p.testCount} tests` : ""}
          price={p.price}
          mrp={p.mrp}
        />
      ))}
    </div>
  );
}
