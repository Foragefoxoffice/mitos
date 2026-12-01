import { useNavigate } from "react-router-dom";
import { chapterBreakdown } from "../../utils/chapterBreakdown";
import { FiEye, FiArrowLeft } from "react-icons/fi";
import ResultSummary from "../results/ResultSummary";

// Normal/custom test result popup — same props as before, now rendered with
// the shared ResultSummary design (also used by test series).
const NEET_SUBJECTS = ["Physics", "Chemistry", "Biology"];

const normalizeToNEET = (raw = "") => {
  const s = String(raw).toLowerCase();
  if (s.includes("phys")) return "Physics";
  if (s.includes("chem")) return "Chemistry";
  if (s.includes("bio") || s.includes("bot") || s.includes("zoo")) return "Biology";
  return null;
};

export const TestResults = ({
  calculateScore,
  totalMarks,
  totalTime,
  timeLeft,
  formatTime,
  userAnswers = {},
  questions = [],
  calculateCorrectAnswers,
  calculateWrongAnswers,
  calculateAccuracy,
  resultsBySubject = {},
  resultsByType = {},
  onShowAnswers,
}) => {
  const navigate = useNavigate();

  // Per-subject correct/wrong (resultsBySubject, else derived from type data)
  const agg = Object.fromEntries(NEET_SUBJECTS.map((n) => [n, { correct: 0, wrong: 0, total: 0 }]));
  const rbs = Object.values(resultsBySubject || {});
  if (rbs.length) {
    rbs.forEach((r) => {
      const key = normalizeToNEET(r?.subjectName || r?.name || r?.subject || r?.title);
      if (!key) return;
      agg[key].correct += Number(r?.correct || 0);
      agg[key].wrong += Number(r?.wrong || 0);
    });
  } else {
    Object.values(resultsByType || {}).forEach((t) => {
      Object.entries(t?.subjects || {}).forEach(([name, d]) => {
        const key = normalizeToNEET(name);
        if (!key) return;
        agg[key].correct += Number(d?.correct || 0);
        agg[key].wrong += Number(d?.wrong || 0);
      });
    });
  }
  // Questions per subject (for the "unanswered" part of each bar)
  (questions || []).forEach((q) => {
    const key = normalizeToNEET(typeof q?.subject === "string" ? q.subject : q?.subject?.name);
    if (key) agg[key].total += 1;
  });

  const subjects = NEET_SUBJECTS
    .filter((n) => agg[n].total > 0 || agg[n].correct + agg[n].wrong > 0)
    .map((n) => ({ name: n, ...agg[n] }));

  const types = Object.values(resultsByType || {}).map((t) => ({
    name: t?.typeName || "General",
    attempted: Number(t?.attempted || 0),
    correct: Number(t?.correct || 0),
    wrong: Number(t?.wrong || 0),
  }));

  const correct = calculateCorrectAnswers();
  const wrong = calculateWrongAnswers();
  const attempted = Object.keys(userAnswers || {}).length;

  return (
    <ResultSummary
      asModal
      title="Test result"
      score={calculateScore()}
      totalMarks={totalMarks}
      timeTaken={formatTime(totalTime - timeLeft)}
      correct={correct}
      wrong={wrong}
      unanswered={Math.max(0, questions.length - attempted)}
      accuracy={Number(calculateAccuracy()) || 0}
      subjects={subjects}
      types={types}
      chapters={chapterBreakdown(questions, userAnswers)}
      actions={[
        { label: "View answers", variant: "primary", icon: <FiEye />, onClick: () => onShowAnswers?.(true) },
        { label: "Take another test", icon: <FiArrowLeft />, onClick: () => navigate("/user/dashboard/test/portions") },
      ]}
    />
  );
};
