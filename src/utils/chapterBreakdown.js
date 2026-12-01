// Chapter analysis for a finished test (app: "Chapter Analysis" modal).
// Every chapter in the test, with answered/correct/wrong/unanswered and
// marks (+4 / −1), worst first so weak chapters come to the top.
const nameOf = (v) => (v && typeof v === "object" ? v.name : v) || null;

export function chapterBreakdown(questions = [], userAnswers = {}) {
  const map = new Map();
  questions.forEach((q) => {
    if (!q) return;
    const id = q.chapterId ?? q.chapter?.id ?? nameOf(q.chapter) ?? "unknown";
    if (!map.has(id)) {
      map.set(id, {
        id, name: nameOf(q.chapter) || q.chapterName || "Other",
        subject: nameOf(q.subject) || q.rawSubject || "",
        total: 0, correct: 0, wrong: 0,
      });
    }
    const row = map.get(id);
    row.total += 1;
    const a = userAnswers[q.id] ?? userAnswers[String(q.id)];
    if (a) { if (a === q.correctOption) row.correct += 1; else row.wrong += 1; }
  });
  return [...map.values()]
    .map((r) => ({ ...r, unanswered: r.total - r.correct - r.wrong, marks: r.correct * 4 - r.wrong }))
    .sort((a, b) => a.marks / a.total - b.marks / b.total || a.name.localeCompare(b.name));
}
