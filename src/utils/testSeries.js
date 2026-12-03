import { chapterBreakdown } from "./chapterBreakdown";
// Pure helpers for the student Test Series pages (no React, no API).
// Result shapes MUST match the mobile app (TestSeriesTestScreen.handleFinish)
// so results saved on either platform render on the other.

/** "coming_soon" | "free" | "purchased" | "first_free" for a package card. */
export function packageStatus(pkg) {
  if (!pkg?.isActive) return "coming_soon";
  if (Number(pkg.price) === 0) return "free";
  if (pkg.isPurchased) return "purchased"; // backend also sets this for bundle owners
  return "first_free";
}

/** "coming_soon" | "locked" | "completed" | "open" for a test card. */
export function testStatus({ test, index, packageStatus: pkgStatus, attempted }) {
  if (!test?.isPublished) return "coming_soon";
  if (pkgStatus === "first_free" && index > 0) return "locked";
  if (attempted) return "completed";
  return "open";
}

/** Store checkout link (utils/cart.js query format). */
export function checkoutUrl({ packageId, bundle } = {}) {
  if (bundle) return "/checkout?bundle=1";
  return `/checkout?package=${packageId}`;
}

/** seconds → "m:ss" (the app's timeTaken format). */
export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Play-endpoint question → shape used by the fulltest components. */
export function mapPlayQuestion(q) {
  const rawSubject = q.subject?.name || null;
  return {
    id: q.id,
    question: q.question,
    // Positional A–D (blanks kept as "" so labels never shift)
    options: [q.optionA, q.optionB, q.optionC, q.optionD].map((o) => o ?? ""),
    correctOption: q.correctOption,
    hint: q.hint,
    image: q.image,
    hintImage: q.hintImage,
    videoUrl: q.videoUrl,
    subjectId: q.subjectId ?? q.subject?.id ?? null,
    rawSubject,
    subject: rawSubject,
    chapterId: q.chapterId ?? q.chapter?.id ?? null,
    chapter: q.chapter?.name || null,
    typeId: q.questionTypeId ?? q.questionType?.id ?? null,
    type: q.questionType?.name || null,
  };
}

/**
 * Score a test-series attempt over ALL questions (+4 / −1 / 0).
 * subjectSeconds: { [subjectId]: seconds spent } merged into resultsBySubject.timeSpent.
 */
export function scoreTestSeries(questions, userAnswers = {}, subjectSeconds = {}) {
  const byId = new Map(questions.map((q) => [String(q.id), q]));
  let score = 0;
  let correct = 0;
  let wrong = 0;
  const resultsBySubject = {};
  const resultsByType = {};

  Object.entries(userAnswers).forEach(([qid, ans]) => {
    const q = byId.get(String(qid));
    if (!q || !ans) return;
    const ok = ans === q.correctOption;
    if (ok) { score += 4; correct += 1; } else { score -= 1; wrong += 1; }

    if (q.subjectId != null) {
      const s = (resultsBySubject[q.subjectId] ||= { subjectName: q.rawSubject, attempted: 0, correct: 0, wrong: 0 });
      s.attempted += 1;
      ok ? (s.correct += 1) : (s.wrong += 1);
    }

    if (q.typeId != null) {
      const subjectName = q.rawSubject || "Unknown Subject";
      const t = (resultsByType[q.typeId] ||= {
        typeId: q.typeId, typeName: q.type || "Unknown Type", attempted: 0, correct: 0, wrong: 0, subjects: {},
      });
      const ts = (t.subjects[subjectName] ||= { subjectId: q.subjectId, attempted: 0, correct: 0, wrong: 0 });
      t.attempted += 1;
      ts.attempted += 1;
      if (ok) { t.correct += 1; ts.correct += 1; } else { t.wrong += 1; ts.wrong += 1; }
    }
  });

  // Merge per-subject time (subjects with time but no attempts still appear,
  // as long as the test has questions for them — same as the app).
  Object.entries(subjectSeconds).forEach(([sid, secs]) => {
    const key = Number(sid);
    if (resultsBySubject[key]) {
      resultsBySubject[key].timeSpent = secs;
    } else {
      const q = questions.find((item) => item.subjectId === key);
      if (q) resultsBySubject[key] = { subjectName: q.rawSubject, attempted: 0, correct: 0, wrong: 0, timeSpent: secs };
    }
  });

  const attempted = correct + wrong;
  return {
    score,
    totalMarks: questions.length * 4,
    correct,
    wrong,
    unanswered: questions.length - attempted,
    accuracy: attempted === 0 ? 0 : Math.round((correct / attempted) * 100),
    resultsBySubject,
    resultsByType,
  };
}

/** Server-relative upload path ("/uploads/…") → absolute URL; full URLs pass through. */
export function assetUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `https://mitoslearning.in${path.startsWith("/") ? "" : "/"}${path}`;
}

/** Saved test-series result (+ its questions) → ResultSummary props. */
export function summaryFromResult(result = {}, questions = []) {
  const perSubjectTotal = {};
  questions.forEach((q) => {
    if (q.subjectId != null) perSubjectTotal[q.subjectId] = (perSubjectTotal[q.subjectId] || 0) + 1;
  });
  const subjects = Object.entries(result.resultsBySubject || {}).map(([sid, s]) => ({
    name: s.subjectName || "Subject",
    correct: Number(s.correct || 0),
    wrong: Number(s.wrong || 0),
    total: perSubjectTotal[sid] || 0,
  }));
  const types = Object.values(result.resultsByType || {}).map((t) => ({
    name: t.typeName || "General",
    attempted: Number(t.attempted || 0),
    correct: Number(t.correct || 0),
    wrong: Number(t.wrong || 0),
  }));
  return {
    score: Number(result.score || 0),
    totalMarks: Number(result.totalMarks || 0),
    correct: Number(result.correct || 0),
    wrong: Number(result.wrong || 0),
    unanswered: Number(result.unanswered || 0),
    accuracy: Number(result.accuracy || 0),
    timeTaken: result.timeTaken || null,
    subjects,
    types,
    chapters: chapterBreakdown(questions, result.userAnswers || {}),
  };
}

/** Shipping form check (same rules as the app). → { field: message } */
export function validateShipping(s = {}) {
  const e = {};
  if (!String(s.name || "").trim()) e.name = "Name is required";
  if (!/^\d{10}$/.test(String(s.phone || "").trim())) e.phone = "Valid 10-digit phone required";
  if (!String(s.address || "").trim()) e.address = "Address is required";
  if (!String(s.city || "").trim()) e.city = "City is required";
  if (!/^\d{6}$/.test(String(s.pincode || "").trim())) e.pincode = "Valid 6-digit pincode required";
  return e;
}

/** Test-series payment summary with an applied test-series coupon
 * (`coupon` = /coupons/validate response or null). Same maths as the app's
 * TestSeriesPaymentScreen: discount capped at the price. */
export function couponTotals(price, coupon) {
  const p = Math.max(0, Number(price) || 0);
  const discount = Math.min(Math.max(0, Number(coupon?.discountAmount) || 0), p);
  return { price: p, discount, pay: p - discount };
}
