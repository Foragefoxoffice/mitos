// My Tests: merge this browser's saved tests with the server's results
// (last 50, saved from web AND app) — same idea as the app's MyTestsScreen.

const parse = (v, fb) => { if (v == null) return fb; if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return fb; } };

export const formatSecs = (s) => {
  const n = Math.max(0, Math.round(Number(s) || 0));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
};

/** Server testresult row → My Tests record (questions loaded later from responses). */
export function serverToRecord(t) {
  const responses = parse(t.responses, []);
  const userAnswers = {};
  (Array.isArray(responses) ? responses : []).forEach((r) => { const id = r?.id ?? r?.questionId; if (id != null && r.userOption) userAnswers[id] = r.userOption; });
  return {
    id: `srv-${t.id}`,
    serverId: t.id,
    fromServer: true,
    date: t.createdAt,
    testName: null,
    score: t.score,
    totalMarks: t.totalMarks,
    correct: t.correct,
    wrong: t.wrong,
    unanswered: t.unanswered,
    accuracy: t.accuracy,
    timeTaken: formatSecs(t.totalTimeTaken),
    resultsBySubject: parse(t.resultsBySubject, {}),
    resultsByType: parse(t.resultsByType, {}),
    responses: Array.isArray(responses) ? responses : [],
    questionCount: Array.isArray(responses) ? responses.length : 0,
    userAnswers,
  };
}

/** Same test saved locally and on the server: same score, within 3 minutes. */
const sameTest = (local, srv) =>
  Number(local.score) === Number(srv.score) &&
  Math.abs(new Date(local.date).getTime() - new Date(srv.createdAt).getTime()) < 3 * 60 * 1000;

export function mergeTests(local = [], server = []) {
  const merged = [...local];
  server.forEach((s) => { if (!local.some((l) => sameTest(l, s))) merged.push(serverToRecord(s)); });
  return merged.sort((a, b) => new Date(b.date) - new Date(a.date));
}

const optionText = (o) => (o && typeof o === "object" ? o.text ?? "" : o ?? "");

/** Web test-page question shape from a raw /questions/by-ids row or an app-saved full response. */
export function toTestQuestion(q) {
  const options = Array.isArray(q.options)
    ? q.options.map(optionText)
    : [q.optionA, q.optionB, q.optionC, q.optionD].filter((x) => x != null && x !== "");
  const subject = (typeof q.subject === "object" ? q.subject?.name : q.subject) || q.rawSubject || "General";
  return {
    id: q.id,
    question: q.question || "",
    image: q.image || null,
    options,
    correctOption: q.correctOption,
    hint: q.hint || "",
    hintImage: q.hintImage || null,
    typeId: q.questionTypeId ?? q.typeId ?? "general",
    type: (typeof q.questionType === "object" ? q.questionType?.name : q.type) || "General",
    subject,
    subjectId: q.subjectId ?? "general",
    chapter: (typeof q.chapter === "object" ? q.chapter?.name : q.chapter) || "General",
    chapterId: q.chapterId ?? "general",
    topicId: q.topicId ?? null,
    topic: (typeof q.topic === "object" ? q.topic?.name : q.topic) || null,
  };
}

/** Question ids a server record needs fetched (none if responses already hold full questions). */
export function idsToFetch(record) {
  const r = record.responses || [];
  if (r.length && r[0]?.question && (r[0]?.options || r[0]?.optionA)) return [];
  return r.map((x) => x?.id ?? x?.questionId).filter((id) => Number.isInteger(Number(id)));
}

/** Questions in the original order: from full responses, or fetched rows by id. */
export function buildQuestions(record, fetched = []) {
  const r = record.responses || [];
  if (!idsToFetch(record).length && r.length) return r.map(toTestQuestion);
  const byId = new Map(fetched.map((q) => [Number(q.id), q]));
  return idsToFetch(record).map((id) => byId.get(Number(id))).filter(Boolean).map(toTestQuestion);
}

const KNOWN_TYPES = ["full-portion", "portion-full-test", "custom-test"];

/** Test type key for filtering; server rows / old saves have no name → "other". */
export const testType = (t) => (KNOWN_TYPES.includes(t?.testName) ? t.testName : "other");

const SORTS = {
  newest: (a, b) => new Date(b.date) - new Date(a.date),
  oldest: (a, b) => new Date(a.date) - new Date(b.date),
  "score-high": (a, b) => Number(b.score) - Number(a.score),
  "score-low": (a, b) => Number(a.score) - Number(b.score),
  "accuracy-high": (a, b) => (Number(b.accuracy) || 0) - (Number(a.accuracy) || 0),
};

/** My Tests toolbar: { type: "all"|key, range: "all"|"7"|"30"|"90" (days), sort: SORTS key }. */
export function filterSortTests(tests = [], { type = "all", range = "all", sort = "newest" } = {}, now = Date.now()) {
  const days = range === "all" ? null : Number(range);
  return tests
    .filter((t) => type === "all" || testType(t) === type)
    .filter((t) => !days || now - new Date(t.date).getTime() <= days * 86400000)
    .sort(SORTS[sort] || SORTS.newest);
}
