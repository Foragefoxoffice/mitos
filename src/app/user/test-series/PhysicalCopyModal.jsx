import { useState } from "react";
import { FiBookOpen, FiCheckCircle } from "react-icons/fi";
import { Modal, Button, Field, inputClass } from "../../../components/ui";
import { createTSPackageOrder, verifyTSPackagePayment } from "../../../utils/api";
import { validateShipping } from "../../../utils/testSeries";
import { formatINR } from "../../../utils/cart";
import useRazorpayCheckout from "../../public-store/useRazorpayCheckout";
import useTSCoupon from "./useTSCoupon";
import CouponSummary from "./CouponSummary";

const FIELDS = [
  { k: "name", label: "Full name", auto: "name" },
  { k: "phone", label: "Phone (10 digits)", auto: "tel", inputMode: "numeric", max: 10 },
  { k: "address", label: "Address", auto: "street-address", textarea: true },
  { k: "city", label: "City", auto: "address-level2" },
  { k: "pincode", label: "Pincode", auto: "postal-code", inputMode: "numeric", max: 6 },
];

// Printed copy + e-test (PHYSICAL), same as the app: shipping address →
// Razorpay → verify with the address. Also upgrades an e-test purchase.
export default function PhysicalCopyModal({ open, onClose, pkg, onPurchased }) {
  const { open: openRazorpay } = useRazorpayCheckout();
  const [ship, setShip] = useState({ name: "", phone: "", address: "", city: "", pincode: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const c = useTSCoupon(pkg?.physicalPrice); // test-series coupon, same as the app
  if (!pkg) return null;

  const set = (k) => (e) => setShip((s) => ({ ...s, [k]: e.target.value }));
  const close = () => { if (!busy) { setMsg(null); c.remove(); onClose(); } };

  const pay = async () => {
    const errs = validateShipping(ship);
    setErrors(errs);
    if (Object.keys(errs).length || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const order = await createTSPackageOrder(pkg.id, "PHYSICAL", c.appliedCode || undefined);
      const shippingDetails = Object.fromEntries(Object.entries(ship).map(([k, v]) => [k, v.trim()]));
      await openRazorpay({
        key: order.key,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "Mitos Learning",
        description: `${pkg.title} — printed copy`,
        prefill: { name: shippingDetails.name, contact: shippingDetails.phone },
        theme: { color: "#35095E" },
        handler: async (resp) => {
          try {
            await verifyTSPackagePayment({
              orderId: resp.razorpay_order_id, paymentId: resp.razorpay_payment_id, signature: resp.razorpay_signature,
              packageId: pkg.id, purchaseType: "PHYSICAL", shippingDetails,
            });
            setDone(true);
            onPurchased?.();
          } catch {
            setMsg("Payment received but we couldn't confirm it yet. It will update shortly — contact support if it doesn't.");
          } finally {
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      }, {
        onFailed: (e) => setMsg(e?.error?.description || "Payment failed. Please try again."),
        onLoadError: (e) => { setBusy(false); setMsg(e?.error?.description); },
      });
    } catch (e) {
      setBusy(false);
      setMsg(e?.response?.data?.message || "Couldn't start the payment. Please try again.");
    }
  };

  const showMrp = pkg.physicalMrp && Number(pkg.physicalMrp) > Number(pkg.physicalPrice);

  return (
    <Modal open={open} onClose={close} size="md" title={done ? "Order placed" : "Printed copy + e-test"}
      footer={done ? <Button onClick={close}>Done</Button> : <>
        <Button variant="secondary" onClick={close} disabled={busy}>Cancel</Button>
        <Button onClick={pay} loading={busy} disabled={!agreed || c.loading}>Pay {formatINR(c.totals.pay)}</Button>
      </>}>
      {done ? (
        <div className="text-center py-4">
          <FiCheckCircle className="mx-auto text-green-600 text-4xl mb-2" />
          <p className="font-semibold text-ink">Your printed copy is on its way.</p>
          <p className="text-sm text-ink-muted mt-1">We'll ship it to {ship.city} ({ship.pincode}). E-test access is active now.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl bg-primary-soft p-3">
            <FiBookOpen className="text-primary text-xl shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold text-ink truncate">{pkg.title}</p>
              <p className="text-sm">
                <span className="font-bold text-primary">{formatINR(pkg.physicalPrice)}</span>
                {showMrp && <span className="ml-2 text-ink-muted line-through">{formatINR(pkg.physicalMrp)}</span>}
                <span className="text-ink-muted"> · printed book delivered + all online tests</span>
              </p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <Field key={f.k} id={`ship-${f.k}`} label={f.label} required error={errors[f.k]} className={f.textarea ? "sm:col-span-2" : ""}>
                {f.textarea ? (
                  <textarea id={`ship-${f.k}`} rows={3} value={ship[f.k]} onChange={set(f.k)} autoComplete={f.auto} className={inputClass} />
                ) : (
                  <input id={`ship-${f.k}`} value={ship[f.k]} onChange={set(f.k)} autoComplete={f.auto}
                    inputMode={f.inputMode} maxLength={f.max} className={inputClass} />
                )}
              </Field>
            ))}
          </div>
          <CouponSummary c={c} disabled={busy} />
          <label className="flex items-start gap-2.5 text-sm text-ink cursor-pointer">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 w-4 h-4 accent-primary shrink-0" />
            <span>I agree to the{" "}
              <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer" className="font-semibold text-accent hover:underline">Terms of Service</a>
              {" "}and{" "}
              <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-semibold text-accent hover:underline">Privacy Policy</a>.
            </span>
          </label>
          {msg && <p className="text-sm text-red-600" role="alert">{msg}</p>}
        </div>
      )}
    </Modal>
  );
}
