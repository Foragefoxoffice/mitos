import { describe, it, expect } from "vitest";
import { availableMonths, resultsInMonth, subjectTime, formatSeconds } from "./monthUtils";

const r = (date, subj) => ({ createdAt: date, resultsBySubject: JSON.stringify(subj || {}) });

describe("analytics month utils", () => {
  it("lists months newest first, unique", () => {
    const m = availableMonths([r("2026-10-03"), r("2026-11-20"), r("2026-11-01"), { createdAt: null }]);
    expect(m.map((x) => x.key)).toEqual(["2026-11", "2026-10"]);
  });
  it("filters to one month", () => {
    expect(resultsInMonth([r("2026-10-03"), r("2026-11-20")], "2026-11")).toHaveLength(1);
  });
  it("sums time per NEET subject (11th/12th, botany/zoology → Biology)", () => {
    const t = subjectTime([
      r("2026-11-01", { a: { subjectName: "11th Physics", timeSpent: 60 }, b: { subjectName: "Zoology", timeSpent: 120 } }),
      r("2026-11-02", { a: { subjectName: "12th Biology", timeSpent: 60 }, c: { subjectName: "Chemistry", timeSpent: 0 } }),
    ]);
    expect(t.total).toBe(240);
    expect(t.subjects.find((s) => s.name === "Biology")).toMatchObject({ seconds: 180, pct: 75 });
  });
  it("null when no time recorded", () => {
    expect(subjectTime([r("2026-11-01", { a: { subjectName: "Physics" } })])).toBeNull();
  });
  it("formats durations", () => {
    expect(formatSeconds(30)).toBe("< 1m");
    expect(formatSeconds(90)).toBe("1m 30s");
    expect(formatSeconds(3720)).toBe("1h 2m");
  });
});

import { weakTopics } from "./monthUtils";
describe("weakTopics", () => {
  const res = (arr) => ({ responses: JSON.stringify(arr) });
  it("groups by topicId, skips unanswered, sorts worst first, drops all-correct", () => {
    const rows = weakTopics([
      res([
        { topicId: 1, topic: "Cell", rawSubject: "11th Biology", userOption: "A", isCorrect: false },
        { topicId: 1, topic: "Cell", rawSubject: "11th Biology", userOption: "B", isCorrect: true },
        { topicId: 2, topic: "Units", rawSubject: "11th Physics", userOption: "C", isCorrect: false },
        { topicId: 3, topic: "Atoms", userOption: "A", isCorrect: true },
        { topicId: 2, topic: "Units", userOption: null, isCorrect: null },
      ]),
      { responses: null },
    ]);
    expect(rows.map((r) => [r.topicId, r.wrongPct])).toEqual([[2, 100], [1, 50]]);
  });
  it("keeps same-named topics with different ids apart and fills a missing name", () => {
    const rows = weakTopics([res([
      { topicId: 5, userOption: "A", isCorrect: false },
      { topicId: 5, topic: "PYQ", userOption: "A", isCorrect: false },
      { topicId: 6, topic: "PYQ", userOption: "A", isCorrect: false },
    ])]);
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.topicId === 5).name).toBe("PYQ");
  });
});
