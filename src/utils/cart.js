// src/utils/cart.js
//
// Pure helpers for the public guest-checkout cart: building a cart from
// query params, describing it for display, formatting money/dates, and
// validating phone/email. No network calls, no React — keeps these
// testable with plain vitest and reusable across StoreLayout pages.

/** 10-digit Indian mobile number rules, mirroring the backend's
 * normalizeCheckoutPhone (backend/src/utils/checkoutPhone.js), except this
 * returns the bare 10 digits (no "+91") since the API adds that itself. */
export function normalizeIndianMobile(input) {
  let digits = String(input ?? "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function isValidEmail(input) {
  if (!input || typeof input !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.trim());
}

/** Builds a cart (and any problems) from URL query params against a loaded
 * catalog. Rules (matching the sales-agent link format and the legacy
 * /user/checkout?plan=&coupon= params, which now redirect here keeping the
 * query string):
 *  - plan=CODE matched case-insensitively against catalog.plans
 *  - bundle=1 takes priority over package=ID
 *  - coupon is uppercased
 * When catalog isn't loaded yet, returns an empty cart with no problems
 * (caller should wait for the catalog before trusting the result). */
export function cartFromQuery(searchParams, catalog) {
  const params =
    searchParams instanceof URLSearchParams
      ? searchParams
      : new URLSearchParams(searchParams || undefined);

  const items = [];
  const problems = [];

  const planParam = params.get("plan");
  const bundleParam = params.get("bundle");
  const packageParam = params.get("package");
  const couponParam = params.get("coupon");

  if (planParam) {
    if (catalog) {
      const plan = (catalog.plans || []).find(
        (p) => p.code?.toLowerCase() === planParam.toLowerCase()
      );
      if (plan) {
        items.push({ type: "PLAN", priceId: plan.priceId });
      } else {
        problems.push(`"${planParam}" isn't an available plan.`);
      }
    }
  }

  if (bundleParam === "1" || bundleParam === "true") {
    if (catalog) {
      if (catalog.bundle) {
        items.push({ type: "TS_BUNDLE" });
      } else {
        problems.push("The test series bundle isn't available right now.");
      }
    }
  } else if (packageParam) {
    // package=5 or package=5,6,7 (several add-ons, like the app's upsell)
    if (catalog) {
      const ids = [...new Set(packageParam.split(",").map((x) => x.trim()).filter(Boolean))];
      ids.forEach((id) => {
        const pkg = (catalog.packages || []).find((p) => String(p.id) === id);
        if (pkg) {
          items.push({ type: "TS_PACKAGE", packageId: pkg.id });
        } else {
          problems.push("That test series package isn't available right now.");
        }
      });
    }
  }

  const coupon = couponParam ? couponParam.trim().toUpperCase() : null;

  return { items, problems, coupon };
}

/** Maps cart items back to catalog data for a client-side summary, before
 * the server quote (with any coupon discount) comes back. */
export function describeCart(items, catalog) {
  if (!catalog || !Array.isArray(items)) return [];

  return items.map((item) => {
    if (item.type === "PLAN") {
      const plan = (catalog.plans || []).find((p) => p.priceId === item.priceId);
      return {
        key: `plan-${item.priceId}`,
        title: plan?.title || "NEET Plan",
        subtitle: plan?.expiresAt ? `Access until ${formatDate(plan.expiresAt)}` : "",
        price: plan?.finalPrice ?? 0,
        mrp: plan?.mrp ?? plan?.finalPrice ?? 0,
      };
    }
    if (item.type === "TS_PACKAGE") {
      const pkg = (catalog.packages || []).find(
        (p) => String(p.id) === String(item.packageId)
      );
      return {
        key: `package-${item.packageId}`,
        title: pkg?.title || "Test Series Package",
        subtitle: pkg?.testCount ? `${pkg.testCount} tests` : "",
        price: pkg?.price ?? 0,
        mrp: pkg?.mrp ?? pkg?.price ?? 0,
      };
    }
    if (item.type === "TS_BUNDLE") {
      const bundle = catalog.bundle;
      return {
        key: "bundle",
        title: bundle?.title || "Test Series Bundle",
        subtitle: bundle?.label || "",
        price: bundle?.price ?? 0,
        mrp: bundle?.mrp ?? bundle?.price ?? 0,
      };
    }
    return { key: `item-${Math.random()}`, title: "Item", subtitle: "", price: 0, mrp: 0 };
  });
}

/** Builds a /checkout link carrying the cart selection + optional coupon. */
export function checkoutUrl({ plan, packageId, packageIds, bundle, coupon } = {}) {
  const params = new URLSearchParams();
  if (plan) params.set("plan", plan);
  const ids = packageIds?.length ? packageIds : packageId ? [packageId] : [];
  if (bundle) {
    params.set("bundle", "1");
  } else if (ids.length) {
    params.set("package", ids.join(","));
  }
  if (coupon) params.set("coupon", coupon);
  const qs = params.toString();
  return qs ? `/checkout?${qs}` : "/checkout";
}

export function formatINR(amount) {
  const n = Number(amount) || 0;
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function formatDate(date) {
  if (!date) return "";
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Test-series add-ons in a cart: { bundle, packageIds }. */
export function addOnsFromItems(items = []) {
  return {
    bundle: items.some((i) => i.type === "TS_BUNDLE"),
    packageIds: items.filter((i) => i.type === "TS_PACKAGE").map((i) => i.packageId),
  };
}

/** Toggle one add-on choice ("bundle" or a package id). Bundle and single
 * packages are exclusive — same as the app's TestSeriesUpsellScreen. */
export function toggleAddOn({ bundle = false, packageIds = [] } = {}, choice) {
  if (choice === "bundle") return { bundle: !bundle, packageIds: [] };
  const has = packageIds.includes(choice);
  return { bundle: false, packageIds: has ? packageIds.filter((id) => id !== choice) : [...packageIds, choice] };
}
