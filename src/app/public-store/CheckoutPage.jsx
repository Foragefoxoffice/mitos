import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import useCatalog from "./useCatalog";
import useRazorpayCheckout from "./useRazorpayCheckout";
import OrderSummary from "./components/OrderSummary";
import ContactFields from "./components/ContactFields";
import CouponField from "./components/CouponField";
import { PageLoading, PageError } from "./components/PageState";
import { cartFromQuery, describeCart, normalizeIndianMobile, isValidEmail, formatINR } from "../../utils/cart";
import { createCheckoutOrder, verifyCheckoutPayment, validateCheckoutCoupon } from "../../utils/publicApi";

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || {};
  } catch {
    return {};
  }
}

function readIsLoggedIn() {
  try {
    return Boolean(localStorage.getItem("token"));
  } catch {
    return false;
  }
}

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { catalog, loading: catalogLoading, error: catalogError } = useCatalog();
  const { open } = useRazorpayCheckout();

  const storedUser = useMemo(readStoredUser, []);
  const isLoggedIn = useMemo(readIsLoggedIn, []);
  const storedPhone = normalizeIndianMobile(storedUser?.phoneNumber);

  const cart = useMemo(() => cartFromQuery(searchParams, catalog), [searchParams, catalog]);
  const lines = useMemo(() => describeCart(cart.items, catalog), [cart.items, catalog]);
  const hasPlan = cart.items.some((i) => i.type === "PLAN");

  const [phone, setPhone] = useState(storedPhone || "");
  const [email, setEmail] = useState(storedUser?.email || "");
  const [errors, setErrors] = useState({});

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [quote, setQuote] = useState(null);
  const autoAppliedRef = useRef(false);

  const [paying, setPaying] = useState(false);
  // Terms + privacy must be accepted before paying (app parity).
  const [agreed, setAgreed] = useState(false);
  const [payError, setPayError] = useState("");

  const catalogOriginal = lines.reduce((sum, l) => sum + (l.price || 0), 0);
  const originalAmount = quote?.originalAmount ?? catalogOriginal;
  const discountAmount = quote?.discountAmount ?? 0;
  const finalAmount = quote?.finalAmount ?? catalogOriginal;

  const applyCoupon = async (rawCode) => {
    const code = (rawCode || "").trim().toUpperCase();
    if (!code) return;
    if (!hasPlan) {
      setCouponError("Coupons apply to NEET plans only");
      return;
    }
    setCouponLoading(true);
    setCouponError("");
    try {
      const validPhone = normalizeIndianMobile(phone);
      const data = await validateCheckoutCoupon({
        code,
        items: cart.items,
        ...(validPhone ? { phone: validPhone } : {}),
      });
      setQuote({
        originalAmount: data.originalAmount,
        discountAmount: data.discountAmount,
        finalAmount: data.finalAmount,
      });
      setAppliedCoupon(data.code || code);
      setCouponInput("");
    } catch (err) {
      setCouponError(err?.response?.data?.message || "Invalid coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setQuote(null);
    setCouponInput("");
    setCouponError("");
  };

  // ?coupon= is auto-applied once, after the catalog has loaded and the
  // cart has a plan (coupons only apply to the plan line).
  useEffect(() => {
    if (autoAppliedRef.current) return;
    if (catalogLoading || !catalog) return;
    if (!cart.coupon || !hasPlan) return;
    autoAppliedRef.current = true;
    applyCoupon(cart.coupon);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog, catalogLoading, cart.coupon, hasPlan]);

  const validate = () => {
    const next = {};
    if (!normalizeIndianMobile(phone)) next.phone = "Enter a valid 10-digit WhatsApp number";
    if (email && !isValidEmail(email)) next.email = "Enter a valid email address";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handlePay = async () => {
    if (!agreed) {
      setPayError("Please accept the Terms of Service and Privacy Policy to continue.");
      return;
    }
    if (!validate()) return;
    setPayError("");
    setPaying(true);

    try {
      sessionStorage.setItem("lastCheckoutUrl", window.location.pathname + window.location.search);
    } catch {
      // ignore — best-effort "try again" convenience only
    }

    let order;
    try {
      order = await createCheckoutOrder({
        items: cart.items,
        phone: normalizeIndianMobile(phone),
        ...(email ? { email: email.trim() } : {}),
        ...(appliedCoupon ? { coupon: appliedCoupon } : {}),
      });
    } catch (err) {
      setPaying(false);
      setPayError(err?.response?.data?.message || "Couldn't start checkout. Please try again.");
      return;
    }

    let lastFailureReason = null;
    const goToFailed = (reason) =>
      navigate(`/payment/failed?order=${order.orderId}&reason=${encodeURIComponent(reason)}`);

    await open(
      {
        key: order.key,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "Mitos Learning",
        prefill: order.prefill,
        theme: { color: "#35095E" }, // Razorpay widget needs a hex — brand primary (--color-primary)
        handler: async (response) => {
          try {
            const receipt = await verifyCheckoutPayment({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            if (receipt.state === "FULFILLED") {
              navigate(`/payment/success?order=${order.orderId}`);
            } else {
              navigate(`/payment/pending?order=${order.orderId}`);
            }
          } catch {
            navigate(`/payment/pending?order=${order.orderId}`);
          }
        },
        modal: {
          // Razorpay keeps the modal open after a failed attempt so the buyer
          // can retry; only send them to the failed page once they give up.
          ondismiss: () => {
            setPaying(false);
            if (lastFailureReason) goToFailed(lastFailureReason);
          },
        },
      },
      {
        onFailed: (resp) => {
          lastFailureReason = resp?.error?.description || "Payment failed";
        },
        onLoadError: (resp) => {
          setPaying(false);
          goToFailed(resp?.error?.description || "Payment failed");
        },
      }
    );
  };

  if (catalogLoading) return <PageLoading label="Loading checkout..." />;
  if (catalogError || !catalog) {
    return <PageError message={catalogError || "Couldn't load checkout right now."} />;
  }

  if (cart.items.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-ink">Choose a plan</h1>
        <p className="mt-2 text-ink-muted">Your cart is empty. Pick a NEET plan or a test series to continue.</p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link to="/plans" className="rounded-xl bg-primary text-white font-semibold px-5 py-2.5">
            Browse Plans
          </Link>
          <Link to="/test-series" className="rounded-full border border-line text-ink font-semibold px-5 py-2.5">
            Test Series
          </Link>
        </div>
      </div>
    );
  }

  const readOnlyContact = isLoggedIn && Boolean(storedPhone);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-14 pb-28 md:pb-14">
      <h1 className="text-2xl sm:text-3xl font-bold text-ink">Checkout</h1>

      {cart.problems.length > 0 && (
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <div>{cart.problems.map((p) => <p key={p}>{p}</p>)}</div>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 md:grid-cols-[1fr_380px] gap-8 md:items-start">
        {/* Summary first on mobile — price is the focal point */}
        <div className="order-1 md:order-2">
          <OrderSummary
            lines={lines}
            originalAmount={originalAmount}
            discountAmount={discountAmount}
            finalAmount={finalAmount}
          />
        </div>

        <div className="order-2 md:order-1 space-y-6">
          <section>
            <h2 className="text-sm font-semibold text-ink-muted uppercase tracking-wide mb-3">Contact details</h2>
            <ContactFields
              phone={phone}
              setPhone={setPhone}
              email={email}
              setEmail={setEmail}
              readOnly={readOnlyContact}
              errors={errors}
            />
          </section>

          {hasPlan && (
            <section>
              <h2 className="text-sm font-semibold text-ink-muted uppercase tracking-wide mb-3">Coupon</h2>
              <CouponField
                code={couponInput}
                setCode={setCouponInput}
                appliedCode={appliedCoupon}
                loading={couponLoading}
                error={couponError}
                onApply={applyCoupon}
                onRemove={removeCoupon}
              />
            </section>
          )}

          {payError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {payError}
            </div>
          )}

          <label className="flex items-start gap-2.5 text-sm text-ink cursor-pointer">
            <input type="checkbox" checked={agreed}
              onChange={(e) => { setAgreed(e.target.checked); if (e.target.checked) setPayError(""); }}
              className="mt-0.5 w-4 h-4 accent-primary shrink-0" />
            <span>
              I agree to the{" "}
              <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer" className="font-semibold text-accent hover:underline">Terms of Service</a>
              {" "}and{" "}
              <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="font-semibold text-accent hover:underline">Privacy Policy</a>.
            </span>
          </label>

          {/* Desktop pay button lives with the form; mobile uses the sticky bar below */}
          <button
            type="button"
            onClick={handlePay}
            disabled={paying || !agreed}
            className="hidden md:flex w-full items-center justify-center gap-2 rounded-xl bg-primary text-white font-semibold text-base px-6 py-4 hover:bg-primary-hover disabled:opacity-50 transition-colors"
          >
            {paying && <Loader2 className="w-4 h-4 animate-spin" />}
            Pay {formatINR(finalAmount)}
          </button>

          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <ShieldCheck className="w-3.5 h-3.5" /> Secure payment by Razorpay &middot; UPI, cards, netbanking
          </p>
        </div>
      </div>

      {/* Sticky pay bar on mobile */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-line px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
        <button
          type="button"
          onClick={handlePay}
          disabled={paying || !agreed}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary text-white font-semibold text-base px-6 py-3.5 disabled:opacity-50 transition-colors"
        >
          {paying && <Loader2 className="w-4 h-4 animate-spin" />}
          Pay {formatINR(finalAmount)}
        </button>
      </div>
    </div>
  );
}
