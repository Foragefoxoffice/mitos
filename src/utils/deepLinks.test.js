import { describe, it, expect } from "vitest";
import { deepLinkPath } from "./deepLinks";
describe("deepLinkPath", () => {
  it("maps every admin option the web has", () => {
    expect(deepLinkPath("ErrorBook")).toBe("/user/error-book");
    expect(deepLinkPath("Subscription")).toBe("/plans");
    expect(deepLinkPath("PracticeHome")).toBe("/user/dashboard/practice/subjects");
  });
  it("null for none / unknown / Notifications", () => {
    expect(deepLinkPath("")).toBeNull();
    expect(deepLinkPath("Notifications")).toBeNull();
    expect(deepLinkPath("Nope")).toBeNull();
  });
});
