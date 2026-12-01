import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiTarget, FiChevronRight } from "react-icons/fi";
import { fetchResultByUser } from "../utils/api";
import { predictScore, recentTests } from "../utils/scorePredict";

// Home: predicted NEET score (/720) + accuracy, from the last 30 days' tests.
// Hidden until the student has taken a test.
export default function ScoreCard({ className = "" }) {
  const navigate = useNavigate();
  const [pred, setPred] = useState(null);
  useEffect(() => {
    let alive = true;
    const uid = (() => { try { return localStorage.getItem("userId"); } catch { return null; } })();
    if (!uid) return undefined;
    fetchResultByUser(uid)
      .then((res) => { if (alive) setPred(predictScore(recentTests(Array.isArray(res?.data) ? res.data : []))); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!pred) return null;
  return (
    <button type="button" onClick={() => navigate("/user/neet-score-predictor")}
      className={`w-full text-left rounded-xl bg-surface border border-line shadow-sm p-5 flex items-center gap-4 hover:shadow-md hover:border-primary/40 transition ${className}`}>
      <span className="w-12 h-12 rounded-full bg-primary-soft text-primary flex items-center justify-center text-2xl shrink-0"><FiTarget /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-ink-muted">Predicted NEET score</span>
        <span className="block text-2xl font-extrabold text-ink leading-tight">{pred.total}<span className="text-base font-semibold text-ink-muted"> / 720</span></span>
      </span>
      <span className="hidden sm:flex gap-4 text-center">
        {["Physics", "Chemistry", "Biology"].map((k) => (
          <span key={k}>
            <span className="block text-sm font-bold text-ink">{pred.subjects[k].score}</span>
            <span className="block text-xs text-ink-muted">{k}</span>
          </span>
        ))}
      </span>
      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-primary-soft text-primary text-xs font-semibold px-3 py-1.5">
        {pred.meanAcc}% accuracy <FiChevronRight />
      </span>
    </button>
  );
}
