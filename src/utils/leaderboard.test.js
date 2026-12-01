import { describe, it, expect } from "vitest";
import { parseLeaderboard } from "./leaderboard";

describe("parseLeaderboard", () => {
  it("reads the backend { entries, totalUsers } shape", () => {
    expect(parseLeaderboard({ entries: [{ id: 1 }], totalUsers: 40 })).toEqual({ entries: [{ id: 1 }], totalUsers: 40 });
  });
  it("accepts a legacy plain array", () => {
    expect(parseLeaderboard([{ id: 1 }, { id: 2 }])).toEqual({ entries: [{ id: 1 }, { id: 2 }], totalUsers: 2 });
  });
  it("handles null / junk", () => {
    expect(parseLeaderboard(null)).toEqual({ entries: [], totalUsers: 0 });
    expect(parseLeaderboard({ entries: "x" })).toEqual({ entries: [], totalUsers: 0 });
  });
});
