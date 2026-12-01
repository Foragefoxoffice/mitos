// "Continue practice": the current practice session saved in this browser.
const KEY = "practice_resume_v1";

export function savePracticeResume(session) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...session, savedAt: Date.now() })); } catch { /* full / blocked */ }
}
export function loadPracticeResume() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    return s && Array.isArray(s.questions) && s.questions.length ? s : null;
  } catch { return null; }
}
export function clearPracticeResume() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
/** { done, total, percent } for the Continue card */
export function resumeProgress(s) {
  const total = s?.questions?.length || 0;
  const done = total ? s.questions.filter((q) => s.userAnswers?.[q.id]).length : 0;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}
