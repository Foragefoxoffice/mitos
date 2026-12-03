import { useCallback, useState } from "react";
import { validateTSCoupon } from "../../../utils/api";
import { couponTotals } from "../../../utils/testSeries";

// Test-series coupon box state (same rules as the app's TestSeriesPaymentScreen):
// only coupons the admin marked "Applies To: Test Series" work here.
export default function useTSCoupon(price) {
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState(null); // /coupons/validate response
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const apply = useCallback(async (raw) => {
    const c = String(raw || "").trim().toUpperCase();
    if (!c) return;
    setLoading(true);
    setError("");
    setCoupon(null);
    try {
      setCoupon(await validateTSCoupon(c, Number(price) || 0));
      setCode("");
    } catch (e) {
      setError(e?.response?.data?.message || "Invalid coupon code");
    } finally {
      setLoading(false);
    }
  }, [price]);

  const remove = useCallback(() => { setCoupon(null); setCode(""); setError(""); }, []);

  return {
    code, setCode: (v) => { setCode(v); if (error) setError(""); },
    coupon, appliedCode: coupon?.code || null, error, loading, apply, remove,
    totals: couponTotals(price, coupon),
  };
}
