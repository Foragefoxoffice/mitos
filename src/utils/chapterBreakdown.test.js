import { describe, it, expect } from "vitest";
import { chapterBreakdown } from "./chapterBreakdown";

describe("chapterBreakdown", () => {
  const qs = [
    { id: 1, chapterId: 10, chapter: "Units", subject: "11th Physics", correctOption: "A" },
    { id: 2, chapterId: 10, chapter: "Units", subject: "11th Physics", correctOption: "B" },
    { id: 3, chapterId: 20, chapter: { id: 20, name: "Cell" }, subject: { name: "11th Biology" }, correctOption: "C" },
    { id: 4, chapterId: 30, chapter: "Atoms", correctOption: "D" },
  ];
  it("lists every chapter (incl. unanswered), counts and marks, worst first", () => {
    const rows = chapterBreakdown(qs, { 1: "A", 2: "C", "3": "C" });
    expect(rows.map((r) => r.name)).toEqual(["Atoms", "Units", "Cell"]);
    expect(rows.find((r) => r.name === "Units")).toMatchObject({ total: 2, correct: 1, wrong: 1, unanswered: 0, marks: 3, subject: "11th Physics" });
    expect(rows.find((r) => r.name === "Cell")).toMatchObject({ correct: 1, marks: 4, subject: "11th Biology" });
    expect(rows.find((r) => r.name === "Atoms")).toMatchObject({ unanswered: 1, marks: 0 });
  });
  it("empty test → []", () => { expect(chapterBreakdown([], {})).toEqual([]); });
});
