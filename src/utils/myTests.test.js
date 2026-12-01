import { describe, it, expect } from "vitest";
import { mergeTests, serverToRecord, idsToFetch, buildQuestions, formatSecs } from "./myTests";

const srv = (id, createdAt, score, responses) => ({ id, createdAt, score, totalMarks: 40, correct: 1, wrong: 0, unanswered: 9, accuracy: 100, totalTimeTaken: 95, resultsBySubject: "{}", responses: JSON.stringify(responses || []) });

describe("myTests", () => {
  it("adds server-only tests, skips ones already saved locally, newest first", () => {
    const local = [{ id: 1, date: "2026-11-20T10:00:30Z", score: 12 }];
    const merged = mergeTests(local, [
      srv(7, "2026-11-20T10:01:00Z", 12),      // same test (score + time) → skipped
      srv(8, "2026-11-25T09:00:00Z", 30),      // phone test → added
      srv(9, "2026-11-20T10:01:00Z", 16),      // same time, different score → added
    ]);
    expect(merged).toHaveLength(3);
    expect(merged[0].id).toBe("srv-8");
    expect(merged.filter((t) => t.fromServer).map((t) => t.serverId).sort()).toEqual([8, 9]);
  });
  it("maps a server row: time, answers from responses", () => {
    const r = serverToRecord(srv(3, "2026-11-01T00:00:00Z", 4, [{ id: 11, userOption: "B", isCorrect: true }, { id: 12, userOption: null }]));
    expect(r.timeTaken).toBe("1:35");
    expect(r.userAnswers).toEqual({ 11: "B" });
    expect(r.questionCount).toBe(2);
  });
  it("fetches ids for compact responses; keeps order; drops missing", () => {
    const rec = serverToRecord(srv(3, "2026-11-01", 0, [{ id: 12 }, { id: 11 }, { id: 99 }]));
    expect(idsToFetch(rec)).toEqual([12, 11, 99]);
    const qs = buildQuestions(rec, [
      { id: 11, question: "Q11", optionA: "a", optionB: "b", optionC: "", optionD: null, correctOption: "A", subject: { name: "11th Physics" } },
      { id: 12, question: "Q12", optionA: "a", optionB: "b", optionC: "c", optionD: "d", correctOption: "B" },
    ]);
    expect(qs.map((q) => q.id)).toEqual([12, 11]);
    expect(qs[1].options).toEqual(["a", "b"]);
    expect(qs[1].subject).toBe("11th Physics");
  });
  it("uses app-saved full responses without fetching", () => {
    const rec = serverToRecord(srv(4, "2026-11-01", 0, [{ id: 5, question: "Q", options: ["x", { key: "B", text: "y" }], correctOption: "B", subject: "Physics", userOption: "B" }]));
    expect(idsToFetch(rec)).toEqual([]);
    expect(buildQuestions(rec)[0].options).toEqual(["x", "y"]);
  });
  it("formats seconds", () => { expect(formatSecs(0)).toBe("0:00"); expect(formatSecs(605)).toBe("10:05"); });
});

import { filterSortTests, testType } from "./myTests";

describe("filterSortTests", () => {
  const now = new Date("2026-12-01T12:00:00Z").getTime();
  const day = 86400000;
  const list = [
    { id: 1, testName: "full-portion", date: new Date(now - 1 * day).toISOString(), score: 10, accuracy: 50 },
    { id: 2, testName: "portion-full-test", date: new Date(now - 10 * day).toISOString(), score: 40, accuracy: 90 },
    { id: 3, testName: null, date: new Date(now - 100 * day).toISOString(), score: -3, accuracy: 0 },
    { id: 4, testName: "custom-test", date: new Date(now - 3 * day).toISOString(), score: 25, accuracy: "70" },
  ];
  const ids = (r) => r.map((t) => t.id);

  it("maps unknown names to 'other'", () => {
    expect(testType({ testName: null })).toBe("other");
    expect(testType({ testName: "custom-test" })).toBe("custom-test");
  });
  it("defaults to newest first, all types, all time", () => {
    expect(ids(filterSortTests(list, {}, now))).toEqual([1, 4, 2, 3]);
  });
  it("filters by type", () => {
    expect(ids(filterSortTests(list, { type: "other" }, now))).toEqual([3]);
    expect(ids(filterSortTests(list, { type: "full-portion" }, now))).toEqual([1]);
  });
  it("filters by last N days", () => {
    expect(ids(filterSortTests(list, { range: "7" }, now))).toEqual([1, 4]);
    expect(ids(filterSortTests(list, { range: "30" }, now))).toEqual([1, 4, 2]);
  });
  it("sorts by oldest, score and accuracy", () => {
    expect(ids(filterSortTests(list, { sort: "oldest" }, now))).toEqual([3, 2, 4, 1]);
    expect(ids(filterSortTests(list, { sort: "score-high" }, now))).toEqual([2, 4, 1, 3]);
    expect(ids(filterSortTests(list, { sort: "score-low" }, now))).toEqual([3, 1, 4, 2]);
    expect(ids(filterSortTests(list, { sort: "accuracy-high" }, now))).toEqual([2, 4, 1, 3]);
  });
  it("does not mutate the input", () => {
    const copy = [...list];
    filterSortTests(list, { sort: "oldest" }, now);
    expect(list).toEqual(copy);
  });
});
