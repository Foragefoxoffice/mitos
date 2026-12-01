import { describe, it, expect } from "vitest";
import { predictScore, recentTests } from "./scorePredict";

const t = (date, subj) => ({ createdAt: date, resultsBySubject: JSON.stringify(subj) });

describe("predictScore (app maths)", () => {
  it("pools per subject across grades and applies the NEET factors", () => {
    const r = predictScore([
      t("2026-11-20", { a: { subjectName: "11th Physics", correct: 7, wrong: 3 }, b: { subjectName: "Zoology", correct: 9, wrong: 1 } }),
      t("2026-11-21", { a: { subjectName: "12th Physics", correct: 0, wrong: 10 } }),
    ]);
    expect(r.subjects.Physics).toEqual({ acc: 35, score: 63 });   // 7/20 → 35% × 1.8
    expect(r.subjects.Biology).toEqual({ acc: 90, score: 324 });  // 90% × 3.6
    expect(r.subjects.Chemistry.score).toBe(0);
    expect(r.total).toBe(387);
  });
  it("null when nothing answered", () => { expect(predictScore([t("2026-11-20", {})])).toBeNull(); });
  it("keeps only the last 30 days, else falls back to everything", () => {
    const now = new Date("2026-11-28T00:00:00Z");
    expect(recentTests([t("2026-11-20", {}), t("2026-09-01", {})], now)).toHaveLength(1);
    expect(recentTests([t("2026-09-01", {})], now)).toHaveLength(1);
  });
});
