import { describe, it, expect } from "vitest";
import { timerStartValue } from "./testTimer";

describe("timerStartValue", () => {
  it("starts a fresh test at full time", () => {
    expect(timerStartValue({ timeLeft: 0, totalTime: 600, timeUp: false })).toBe(600);
  });
  it("continues a running test where it is", () => {
    expect(timerStartValue({ timeLeft: 120, totalTime: 600, timeUp: false })).toBe(120);
  });
  it("never restarts once time is up (failed auto-submit + Retry bar)", () => {
    expect(timerStartValue({ timeLeft: 0, totalTime: 600, timeUp: true })).toBeNull();
  });
});
