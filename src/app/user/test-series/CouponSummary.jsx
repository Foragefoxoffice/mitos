import CouponField from "../../public-store/components/CouponField";
import { formatINR } from "../../../utils/cart";

// Coupon box + price lines, shared by the e-test and printed-copy popups.
export default function CouponSummary({ c, disabled = false }) {
  const { price, discount, pay } = c.totals;
  return (
    <div className="space-y-3">
      <div className={disabled ? "pointer-events-none opacity-60" : ""}>
        <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-1.5">Have a test series coupon?</p>
        <CouponField code={c.code} setCode={c.setCode} appliedCode={c.appliedCode}
          loading={c.loading} error={c.error} onApply={c.apply} onRemove={c.remove} />
      </div>
      <div className="rounded-xl bg-page border border-line p-3 text-sm space-y-1.5">
        <div className="flex justify-between text-ink-muted"><span>Price</span><span>{formatINR(price)}</span></div>
        {discount > 0 && (
          <div className="flex justify-between text-green-700 font-medium">
            <span>Coupon {c.appliedCode}</span><span>−{formatINR(discount)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-ink pt-1.5 border-t border-line">
          <span>To pay</span><span>{formatINR(pay)}</span>
        </div>
      </div>
    </div>
  );
}
