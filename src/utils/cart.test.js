import { describe, it, expect } from "vitest";
import {
  normalizeIndianMobile,
  isValidEmail,
  cartFromQuery,
  describeCart,
  checkoutUrl,
  formatINR,
  formatDate,
  addOnsFromItems,
  toggleAddOn,
} from "./cart";

const catalog = {
  plans: [
    { code: "NEET_2027", title: "NEET 2027 Plan", priceId: 11, finalPrice: 1049, mrp: 1999, expiresAt: "2027-06-01", offerPercent: 47 },
    { code: "NEET_2026", title: "NEET 2026 Plan", priceId: 10, finalPrice: 899, mrp: 1499, expiresAt: "2026-06-01", offerPercent: 40 },
  ],
  packages: [
    { id: 5, title: "Physics Booster", price: 499, mrp: 799, testCount: 20 },
    { id: 6, title: "Chemistry Booster", price: 399, mrp: 699, testCount: 15 },
  ],
  bundle: { price: 1499, mrp: 2999, title: "All Access Bundle", label: "Best value" },
  features: [],
};

describe("normalizeIndianMobile", () => {
  it("accepts a plain 10-digit number", () => {
    expect(normalizeIndianMobile("9876543210")).toBe("9876543210");
  });
  it("strips spaces, dashes and a +91 prefix", () => {
    expect(normalizeIndianMobile("+91 98765-43210")).toBe("9876543210");
  });
  it("strips a bare 91 country code", () => {
    expect(normalizeIndianMobile("919876543210")).toBe("9876543210");
  });
  it("strips a leading trunk 0", () => {
    expect(normalizeIndianMobile("09876543210")).toBe("9876543210");
  });
  it("rejects a number not starting 6-9", () => {
    expect(normalizeIndianMobile("5876543210")).toBe(null);
  });
  it("rejects a too-short number", () => {
    expect(normalizeIndianMobile("98765")).toBe(null);
  });
  it("rejects empty and null input", () => {
    expect(normalizeIndianMobile("")).toBe(null);
    expect(normalizeIndianMobile(null)).toBe(null);
  });
});

describe("isValidEmail", () => {
  it("accepts a normal email", () => {
    expect(isValidEmail("a@b.com")).toBe(true);
  });
  it("rejects missing @ or domain", () => {
    expect(isValidEmail("a-b.com")).toBe(false);
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail(null)).toBe(false);
  });
});

describe("cartFromQuery", () => {
  it("builds a PLAN item matching plan= case-insensitively", () => {
    const { items, problems, coupon } = cartFromQuery(new URLSearchParams("plan=neet_2027"), catalog);
    expect(items).toEqual([{ type: "PLAN", priceId: 11 }]);
    expect(problems).toEqual([]);
    expect(coupon).toBe(null);
  });

  it("matches the legacy /user/checkout params (plan + coupon)", () => {
    const { items, coupon } = cartFromQuery(new URLSearchParams("plan=NEET_2026&coupon=mitos50"), catalog);
    expect(items).toEqual([{ type: "PLAN", priceId: 10 }]);
    expect(coupon).toBe("MITOS50");
  });

  it("reports a problem for an unknown plan code", () => {
    const { items, problems } = cartFromQuery(new URLSearchParams("plan=NOT_REAL"), catalog);
    expect(items).toEqual([]);
    expect(problems).toEqual([`"NOT_REAL" isn't an available plan.`]);
  });

  it("gives bundle=1 priority over package=ID", () => {
    const { items, problems } = cartFromQuery(new URLSearchParams("bundle=1&package=5"), catalog);
    expect(items).toEqual([{ type: "TS_BUNDLE" }]);
    expect(problems).toEqual([]);
  });

  it("builds a TS_PACKAGE item when no bundle is requested", () => {
    const { items } = cartFromQuery(new URLSearchParams("package=5"), catalog);
    expect(items).toEqual([{ type: "TS_PACKAGE", packageId: 5 }]);
  });

  it("combines a plan and a package", () => {
    const { items } = cartFromQuery(new URLSearchParams("plan=NEET_2027&package=5"), catalog);
    expect(items).toEqual([
      { type: "PLAN", priceId: 11 },
      { type: "TS_PACKAGE", packageId: 5 },
    ]);
  });

  it("returns an empty cart with no problems while the catalog isn't loaded", () => {
    const { items, problems } = cartFromQuery(new URLSearchParams("plan=NEET_2027"), null);
    expect(items).toEqual([]);
    expect(problems).toEqual([]);
  });
});

describe("describeCart", () => {
  it("describes a plan + package cart from the catalog", () => {
    const lines = describeCart(
      [{ type: "PLAN", priceId: 11 }, { type: "TS_PACKAGE", packageId: 5 }],
      catalog
    );
    expect(lines).toEqual([
      { key: "plan-11", title: "NEET 2027 Plan", subtitle: "Access until 1 Jun 2027", price: 1049, mrp: 1999 },
      { key: "package-5", title: "Physics Booster", subtitle: "20 tests", price: 499, mrp: 799 },
    ]);
  });

  it("returns an empty array without a catalog", () => {
    expect(describeCart([{ type: "PLAN", priceId: 11 }], null)).toEqual([]);
  });
});

describe("checkoutUrl", () => {
  it("builds a plan + coupon url", () => {
    expect(checkoutUrl({ plan: "NEET_2027", coupon: "MITOS50" })).toBe("/checkout?plan=NEET_2027&coupon=MITOS50");
  });
  it("prefers bundle over packageId", () => {
    expect(checkoutUrl({ bundle: true, packageId: 5 })).toBe("/checkout?bundle=1");
  });
  it("returns a bare /checkout with no params", () => {
    expect(checkoutUrl({})).toBe("/checkout");
    expect(checkoutUrl()).toBe("/checkout");
  });
});

describe("formatINR", () => {
  it("formats with the rupee sign and Indian grouping", () => {
    expect(formatINR(1049)).toBe("₹1,049");
    expect(formatINR(0)).toBe("₹0");
  });
});

describe("formatDate", () => {
  it("formats as '1 Jun 2027'", () => {
    expect(formatDate("2027-06-01")).toBe("1 Jun 2027");
  });
  it("returns '' for an invalid date", () => {
    expect(formatDate("not-a-date")).toBe("");
    expect(formatDate(null)).toBe("");
  });
});

describe("multiple test-series add-ons (app upsell parity)", () => {
  it("reads several packages from package=5,6", () => {
    const { items, problems } = cartFromQuery(new URLSearchParams("plan=NEET_2027&package=5,6"), catalog);
    expect(items).toEqual([
      { type: "PLAN", priceId: 11 },
      { type: "TS_PACKAGE", packageId: 5 },
      { type: "TS_PACKAGE", packageId: 6 },
    ]);
    expect(problems).toEqual([]);
  });
  it("keeps valid packages and reports an unknown one", () => {
    const { items, problems } = cartFromQuery(new URLSearchParams("package=5,999"), catalog);
    expect(items).toEqual([{ type: "TS_PACKAGE", packageId: 5 }]);
    expect(problems).toHaveLength(1);
  });
  it("builds a url with several packages that round-trips", () => {
    const url = checkoutUrl({ plan: "NEET_2027", packageIds: [5, 6] });
    const { items } = cartFromQuery(new URLSearchParams(url.split("?")[1]), catalog);
    expect(items.filter((i) => i.type === "TS_PACKAGE").map((i) => i.packageId)).toEqual([5, 6]);
  });
  it("addOnsFromItems reads bundle / packages from cart items", () => {
    expect(addOnsFromItems([{ type: "PLAN", priceId: 1 }, { type: "TS_PACKAGE", packageId: 5 }]))
      .toEqual({ bundle: false, packageIds: [5] });
    expect(addOnsFromItems([{ type: "TS_BUNDLE" }])).toEqual({ bundle: true, packageIds: [] });
  });
  it("toggleAddOn: bundle and single packages are exclusive", () => {
    const none = { bundle: false, packageIds: [] };
    const one = toggleAddOn(none, 5);
    expect(one).toEqual({ bundle: false, packageIds: [5] });
    expect(toggleAddOn(one, 6)).toEqual({ bundle: false, packageIds: [5, 6] });
    expect(toggleAddOn(one, 5)).toEqual(none);
    expect(toggleAddOn(one, "bundle")).toEqual({ bundle: true, packageIds: [] });
    expect(toggleAddOn({ bundle: true, packageIds: [] }, 5)).toEqual({ bundle: false, packageIds: [5] });
    expect(toggleAddOn({ bundle: true, packageIds: [] }, "bundle")).toEqual(none);
  });
});
