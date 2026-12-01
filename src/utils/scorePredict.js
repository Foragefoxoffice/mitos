// NEET score prediction — same maths as the app's ScorePredictorPopup:
// tests from the last 30 days, accuracy pooled per subject (correct / (correct+wrong)),
// Physics & Chemistry ×1.8 (max 180), Biology ×3.6 (max 360), total max 720.
const FACTOR = { Physics: 1.8, Chemistry: 1.8, Biology: 3.6 };
const MAX = { Physics: 180, Chemistry: 180, Biology: 360 };

const parse = (v) => { if (v && typeof v === "object") return v; try { return v ? JSON.parse(v) : {}; } catch { return {}; } };
export const neetSubject = (raw = "") => {
  const t = String(raw).toLowerCase();
  if (t.includes("phys")) return "Physics";
  if (t.includes("chem")) return "Chemistry";
  if (t.includes("bio") || t.includes("bot") || t.includes("zoo")) return "Biology";
  return null;
};

/** Tests in the last 30 days; falls back to all tests when there are none recent. */
export function recentTests(tests = [], now = new Date()) {
  const from = new Date(now);
  from.setDate(from.getDate() - 30);
  const recent = tests.filter((t) => t?.createdAt && new Date(t.createdAt) >= from);
  return recent.length ? recent : tests;
}

/** → null (no answers) | { total, meanAcc, subjects: { Physics: { acc, score } … } } */
export function predictScore(tests = []) {
  const P = { Physics: { a: 0, c: 0 }, Chemistry: { a: 0, c: 0 }, Biology: { a: 0, c: 0 } };
  tests.forEach((t) => Object.values(parse(t.resultsBySubject)).forEach((s) => {
    const k = neetSubject(s?.subjectName || s?.name);
    if (!k) return;
    const c = Number(s.correct) || 0;
    P[k].c += c;
    P[k].a += c + (Number(s.wrong) || 0);
  }));
  if (!P.Physics.a && !P.Chemistry.a && !P.Biology.a) return null;
  const subjects = {};
  let total = 0;
  Object.keys(P).forEach((k) => {
    const acc = P[k].a ? (P[k].c / P[k].a) * 100 : 0;
    const score = Math.min(MAX[k], acc * FACTOR[k]);
    subjects[k] = { acc: Math.round(acc), score: Math.round(score) };
    total += score;
  });
  const meanAcc = Math.round((subjects.Physics.acc + subjects.Chemistry.acc + subjects.Biology.acc) / 3);
  return { total: Math.round(Math.min(720, total)), meanAcc, subjects };
}
