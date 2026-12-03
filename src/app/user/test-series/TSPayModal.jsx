import { useState } from "react";
import { Link } from "react-router-dom";
import { FiCheckCircle } from "react-icons/fi";
import { Modal, Button } from "../../../components/ui";
import { createTSPackageOrder, verifyTSPackagePayment, createTSBundleOrder, verifyTSBundlePayment } from "../../../utils/api";
import { formatINR } from "../../../utils/cart";
import useRazorpayCheckout from "../../public-store/useRazorpayCheckout";
import useTSCoupon from "./useTSCoupon";
import CouponSummary from "./CouponSummary";

// Logged-in e-test purchase for ONE package or the all-series bundle — the
// app's TestSeriesPaymentScreen flow (create-order → Razorpay → verify), with a
// test-series coupon box. Replaces sending students to the public store
// checkout, which only accepts NEET-plan coupons.
export default function TSPayModal({ open, onClose, pkg = null, bundle = null, onPurchased }) {
  const isBundle = !pkg && !!bundle;
  const item = isBundle ? bundle : pkg;
  const title = isBundle ? (bundle?.title || "All test series bundle") : pkg?.title;
  const c = useTSCoupon(item?.price);
  const { open: openRazorpay } = useRazorpayCheckout();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(false);

  if (!item) return null;
  const showMrp = item.mrp && Number(item.mrp) > Number(item.price);

  const close = () => {
    if (busy) return;
    setMsg(null);
    setDone(false);
    setAgreed(false);
    c.remove();
    onClose();
  };

  const pay = async () => {
    if (busy || !agreed) return;
    setBusy(true);
    setMsg(null);
    try {
      const order = isBundle
        ? await createTSBundleOrder("ETEST", c.appliedCode || undefined)
        : await createTSPackageOrder(pkg.id, "ETEST", c.appliedCode || undefined);
      await openRazorpay({
        key: order.key,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency || "INR",
        name: "Mitos Learning",
        description: title,
        theme: { color: "#35095E" },
        handler: async (resp) => {
          const body = { orderId: resp.razorpay_order_id, paymentId: resp.razorpay_payment_id, signature: resp.razorpay_signature, purchaseType: "ETEST" };
          try {
            if (isBundle) await verifyTSBundlePayment(body);
            else await verifyTSPackagePayment({ ...body, packageId: pkg.id });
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
        onLoadError: (e) => { setBusy(false); setMsg(e?.error?.description || "Couldn't open the payment window."); },
      });
    } catch (e) {
      setBusy(false);
      setMsg(e?.response?.data?.message || "Couldn't start the payment. Please try again.");
    }
  };

  return (
    <Modal open={open} onClose={close} size="sm" title={done ? "Payment successful" : isBundle ? "Get all test series" : "Buy test series"}
      dismissible={!busy}>
      {done ? (
        <div className="text-center py-2">
          <FiCheckCircle className="mx-auto text-green-600 text-5xl mb-3" />
          <p className="font-semibold text-ink">{title} is unlocked</p>
          <p className="text-sm text-ink-muted mt-1">All its tests are now open for you.</p>
          <Button className="mt-5" fullWidth onClick={close}>Start practising</Button>
        </div>
      ) : (
        <>
          <div className="text-center mb-4">
            <p className="font-semibold text-ink">{title}</p>
            <p className="mt-1">
              <span className="text-2xl font-bold text-primary">{formatINR(item.price)}</span>
              {showMrp && <span className="ml-2 text-sm text-ink-muted line-through">{formatINR(item.mrp)}</span>}
            </p>
            <p className="text-xs text-ink-muted mt-1">E-test access{isBundle ? " to every test series" : ""}</p>
          </div>

          <CouponSummary c={c} disabled={busy} />

          <label className="flex items-start gap-2 mt-4 text-xs text-ink-muted cursor-pointer">
            <input type="checkbox" className="mt-0.5 accent-primary" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>
              I agree to the <Link to="/terms-and-conditions" target="_blank" className="text-primary font-semibold hover:underline">Terms</Link> and{" "}
              <Link to="/privacy-policy" target="_blank" className="text-primary font-semibold hover:underline">Privacy Policy</Link>
            </span>
          </label>

          {msg && <p className="mt-3 text-sm text-red-600">{msg}</p>}

          <div className="mt-4 space-y-2">
            <Button fullWidth onClick={pay} disabled={!agreed || busy || c.loading}>
              {busy ? "Opening payment…" : `Pay ${formatINR(c.totals.pay)}`}
            </Button>
            <Button variant="ghost" fullWidth onClick={close} disabled={busy}>Not now</Button>
          </div>
        </>
      )}
    </Modal>
  );
}
