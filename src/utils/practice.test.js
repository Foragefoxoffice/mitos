import { describe, it, expect } from "vitest";
import { cleanOptions, favoriteIdSet } from "./practice";

describe("cleanOptions", () => {
  it("drops blank / whitespace-only / empty-HTML options and keeps A–D labels", () => {
    const q = { optionA: "<p>One</p>", optionB: "<p> </p>", optionC: "", optionD: "Four" };
    expect(cleanOptions(q)).toEqual([
      { key: "A", text: "<p>One</p>" },
      { key: "D", text: "Four" },
    ]);
  });
  it("keeps options that are only an image or math", () => {
    const q = { optionA: '<img src="x.png">', optionB: "$x^2$", optionC: null, optionD: undefined };
    expect(cleanOptions(q).map((o) => o.key)).toEqual(["A", "B"]);
  });
  it("treats &nbsp; as blank", () => {
    expect(cleanOptions({ optionA: "&nbsp;", optionB: "ok" }).map((o) => o.key)).toEqual(["B"]);
  });
});

describe("favoriteIdSet", () => {
  it("reads a plain array", () => {
    expect(favoriteIdSet([{ questionId: 5 }]).has(5)).toBe(true);
  });
  it("reads a { data: [] } wrapper", () => {
    expect(favoriteIdSet({ data: [{ questionId: 6 }] }).has(6)).toBe(true);
  });
  it("is empty for null", () => {
    expect(favoriteIdSet(null).size).toBe(0);
  });
});

import { shuffle } from "./practice";
describe("shuffle", () => {
  it("keeps every item, does not mutate the input", () => {
    const src = [1, 2, 3, 4, 5];
    const out = shuffle(src);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(src).toEqual([1, 2, 3, 4, 5]);
  });
  it("reorders with a deterministic random source", () => {
    expect(shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1]);
  });
});
