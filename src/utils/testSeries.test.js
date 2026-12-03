import { describe, it, expect } from "vitest";
import { packageStatus, testStatus, checkoutUrl, formatClock, mapPlayQuestion, scoreTestSeries } from "./testSeries";

describe("packageStatus", () => {
  it("coming soon when inactive", () => expect(packageStatus({ isActive: false, price: 0 })).toBe("coming_soon"));
  it("free when price 0", () => expect(packageStatus({ isActive: true, price: 0 })).toBe("free"));
  it("purchased (incl. bundle owners — backend sets isPurchased)", () =>
    expect(packageStatus({ isActive: true, price: 499, isPurchased: true })).toBe("purchased"));
  it("first test free otherwise", () => expect(packageStatus({ isActive: true, price: 499, isPurchased: false })).toBe("first_free"));
});

describe("testStatus", () => {
  const t = { isPublished: true };
  it("coming soon beats everything", () =>
    expect(testStatus({ test: { isPublished: false }, index: 3, packageStatus: "first_free", attempted: true })).toBe("coming_soon"));
  it("locks index > 0 when only the first test is free", () =>
    expect(testStatus({ test: t, index: 1, packageStatus: "first_free", attempted: false })).toBe("locked"));
  it("first test is open", () => expect(testStatus({ test: t, index: 0, packageStatus: "first_free", attempted: false })).toBe("open"));
  it("purchased packages never lock", () => expect(testStatus({ test: t, index: 5, packageStatus: "purchased", attempted: false })).toBe("open"));
  it("completed when attempted", () => expect(testStatus({ test: t, index: 2, packageStatus: "free", attempted: true })).toBe("completed"));
});

describe("checkoutUrl", () => {
  it("package", () => expect(checkoutUrl({ packageId: 7 })).toBe("/checkout?package=7"));
  it("bundle", () => expect(checkoutUrl({ bundle: true })).toBe("/checkout?bundle=1"));
});

it("formatClock", () => {
  expect(formatClock(125)).toBe("2:05");
  expect(formatClock(0)).toBe("0:00");
});

describe("mapPlayQuestion", () => {
  it("keeps options positional (A–D) and flattens relations", () => {
    const q = mapPlayQuestion({
      id: 9, question: "Q", optionA: "a", optionB: "", optionC: "c", optionD: "d", correctOption: "C",
      subjectId: 1, subject: { id: 1, name: "Physics" }, chapterId: 4, chapter: { name: "Motion" },
      questionTypeId: 2, questionType: { name: "MCQ" }, hint: "h", image: null, hintImage: null,
    });
    expect(q.options).toEqual(["a", "", "c", "d"]);
    expect(q).toMatchObject({ rawSubject: "Physics", subject: "Physics", chapter: "Motion", typeId: 2, type: "MCQ", correctOption: "C" });
  });
});

describe("scoreTestSeries (app-compatible shape)", () => {
  const qs = [
    { id: 1, correctOption: "A", subjectId: 1, rawSubject: "Physics", typeId: 10, type: "MCQ" },
    { id: 2, correctOption: "A", subjectId: 1, rawSubject: "Physics", typeId: 10, type: "MCQ" },
    { id: 3, correctOption: "A", subjectId: 2, rawSubject: "Biology", typeId: 11, type: "AR" },
    { id: 4, correctOption: "C", subjectId: 2, rawSubject: "Biology", typeId: 10, type: "MCQ" },
  ];
  const answers = { 1: "A", 2: "B", 4: "C" };
  const r = scoreTestSeries(qs, answers, { 1: 120, 2: 30, 3: 15 });

  it("totals", () => {
    expect(r).toMatchObject({ score: 7, totalMarks: 16, correct: 2, wrong: 1, unanswered: 1, accuracy: 67 });
  });
  it("by subject incl. timeSpent and a subject with no attempts", () => {
    expect(r.resultsBySubject[1]).toEqual({ subjectName: "Physics", attempted: 2, correct: 1, wrong: 1, timeSpent: 120 });
    expect(r.resultsBySubject[2]).toEqual({ subjectName: "Biology", attempted: 1, correct: 1, wrong: 0, timeSpent: 30 });
    expect(r.resultsBySubject[3]).toBeUndefined(); // no questions for subject 3 → ignored
  });
  it("by type with per-subject breakdown", () => {
    expect(r.resultsByType[10]).toEqual({
      typeId: 10, typeName: "MCQ", attempted: 3, correct: 2, wrong: 1,
      subjects: {
        Physics: { subjectId: 1, attempted: 2, correct: 1, wrong: 1 },
        Biology: { subjectId: 2, attempted: 1, correct: 1, wrong: 0 },
      },
    });
    expect(r.resultsByType[11]).toBeUndefined(); // unanswered question's type not created
  });
  it("accuracy 0 when nothing attempted", () => {
    expect(scoreTestSeries(qs, {}).accuracy).toBe(0);
  });
});

import { assetUrl } from "./testSeries";
it("assetUrl", () => {
  expect(assetUrl("/uploads/a.pdf")).toBe("https://mitoslearning.in/uploads/a.pdf");
  expect(assetUrl("https://x.com/a.pdf")).toBe("https://x.com/a.pdf");
  expect(assetUrl(null)).toBe("");
});

import { summaryFromResult } from "./testSeries";
describe("summaryFromResult", () => {
  it("maps a saved result + questions into ResultSummary props", () => {
    const result = {
      score: 7, totalMarks: 16, correct: 2, wrong: 1, unanswered: 1, accuracy: 67, timeTaken: "2:05",
      resultsBySubject: { 1: { subjectName: "Physics", attempted: 2, correct: 1, wrong: 1 }, 2: { subjectName: "Biology", attempted: 1, correct: 1, wrong: 0 } },
      resultsByType: { 10: { typeId: 10, typeName: "MCQ", attempted: 3, correct: 2, wrong: 1, subjects: {} } },
    };
    const questions = [{ subjectId: 1 }, { subjectId: 1 }, { subjectId: 2 }, { subjectId: 2 }];
    const s = summaryFromResult(result, questions);
    expect(s).toMatchObject({ score: 7, totalMarks: 16, correct: 2, wrong: 1, unanswered: 1, accuracy: 67, timeTaken: "2:05" });
    expect(s.subjects).toEqual([
      { name: "Physics", correct: 1, wrong: 1, total: 2 },
      { name: "Biology", correct: 1, wrong: 0, total: 2 },
    ]);
    expect(s.types).toEqual([{ name: "MCQ", attempted: 3, correct: 2, wrong: 1 }]);
  });
  it("tolerates missing breakdowns", () => {
    expect(summaryFromResult({ score: 0, totalMarks: 0 }, [])).toMatchObject({ subjects: [], types: [] });
  });
});

import { validateShipping } from "./testSeries";
describe("validateShipping", () => {
  it("accepts a complete address", () => {
    expect(validateShipping({ name: "A", phone: "9876543210", address: "1 St", city: "Chennai", pincode: "600001" })).toEqual({});
  });
  it("flags each bad field", () => {
    expect(Object.keys(validateShipping({ name: " ", phone: "98765", address: "", city: "", pincode: "60001" })).sort())
      .toEqual(["address", "city", "name", "phone", "pincode"]);
  });
});

import { couponTotals } from "./testSeries";
describe("couponTotals", () => {
  it("no coupon → pay full price", () => {
    expect(couponTotals(499, null)).toEqual({ price: 499, discount: 0, pay: 499 });
  });
  it("subtracts the coupon discount", () => {
    expect(couponTotals(499, { discountAmount: 100 })).toEqual({ price: 499, discount: 100, pay: 399 });
  });
  it("never discounts below zero", () => {
    expect(couponTotals(99, { discountAmount: 500 })).toEqual({ price: 99, discount: 99, pay: 0 });
  });
  it("handles string prices", () => {
    expect(couponTotals("299", { discountAmount: "50" }).pay).toBe(249);
  });
});
