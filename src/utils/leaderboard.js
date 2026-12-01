// GET /tests/leaders returns { entries, totalUsers } (testController.js).
// The web used to expect a plain array, so the leaderboard was always empty.
export function parseLeaderboard(raw) {
  if (Array.isArray(raw)) return { entries: raw, totalUsers: raw.length };
  const entries = Array.isArray(raw?.entries) ? raw.entries : [];
  const totalUsers = Number.isFinite(raw?.totalUsers) ? raw.totalUsers : entries.length;
  return { entries, totalUsers };
}
