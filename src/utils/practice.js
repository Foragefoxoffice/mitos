// Practice/test question helpers.

// Options A–D minus the blank ones (2- or 3-option questions used to render
// empty buttons). An option counts as blank when, with HTML tags and &nbsp;
// stripped, nothing is left — unless it holds an image.
export function cleanOptions(question) {
  return ["A", "B", "C", "D"]
    .map((key) => ({ key, text: question?.[`option${key}`] }))
    .filter(({ text }) => {
      if (text === null || text === undefined) return false;
      const s = String(text);
      if (/<img\b/i.test(s)) return true;
      return s.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim().length > 0;
    })
    .map(({ key, text }) => ({ key, text: String(text) }));
}

// Set of favourited question ids. checkFavoriteStatus already returns the
// response body (an array); older code read `.data` and silently got nothing.
export function favoriteIdSet(list) {
  const arr = Array.isArray(list) ? list : Array.isArray(list?.data) ? list.data : [];
  return new Set(arr.map((f) => f?.questionId).filter((id) => id !== undefined && id !== null));
}

/** Fisher–Yates shuffle (new array) — practice order differs every session, like the app. */
export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
