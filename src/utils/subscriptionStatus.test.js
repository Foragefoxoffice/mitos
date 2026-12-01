import { describe, it, expect } from "vitest";
import { computeAccess } from "./subscriptionStatus";

const now = new Date("2026-11-27T10:00:00Z");
const future = new Date("2026-12-10T00:00:00Z");
const past = new Date("2026-11-01T00:00:00Z");

describe("computeAccess", () => {
  it("PREMIUM is premium", () => {
    expect(computeAccess("PREMIUM", null, now)).toEqual({ isPremium: true, isTrialActive: false, isTrialExpired: false });
  });
  it("TRIALED with a future end is premium and an active trial", () => {
    expect(computeAccess("TRIALED", future, now)).toEqual({ isPremium: true, isTrialActive: true, isTrialExpired: false });
  });
  it("TRIALED with a past end is NOT premium and expired", () => {
    expect(computeAccess("TRIALED", past, now)).toEqual({ isPremium: false, isTrialActive: false, isTrialExpired: true });
  });
  it("TRIALED with a null end date is not premium", () => {
    expect(computeAccess("TRIALED", null, now).isPremium).toBe(false);
  });
  it("TRIALED with an invalid date is not premium", () => {
    expect(computeAccess("TRIALED", new Date("nope"), now).isPremium).toBe(false);
  });
  it("REGISTERED is nothing", () => {
    expect(computeAccess("REGISTERED", future, now)).toEqual({ isPremium: false, isTrialActive: false, isTrialExpired: false });
  });
});

import { accessFromUser } from "./subscriptionStatus";

describe("accessFromUser (menu gating from the stored user)", () => {
  it("expired trial user is not premium", () => {
    expect(accessFromUser({ status: "trialed", trialEndsAt: "2026-11-01T00:00:00Z" }, now).isPremium).toBe(false);
  });
  it("active trial user is premium", () => {
    expect(accessFromUser({ status: "TRIALED", trialEndsAt: "2026-12-10T00:00:00Z" }, now).isPremium).toBe(true);
  });
  it("missing user is not premium", () => {
    expect(accessFromUser(null, now).isPremium).toBe(false);
  });
});
