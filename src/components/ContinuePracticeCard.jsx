import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiPlayCircle, FiX } from "react-icons/fi";
import { loadPracticeResume, clearPracticeResume, resumeProgress } from "../utils/practiceResume";

// Home: "Continue where you left off" for an unfinished practice session.
export default function ContinuePracticeCard({ className = "" }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(() => loadPracticeResume());
  if (!session) return null;
  const { done, total, percent } = resumeProgress(session);
  return (
    <div className={`rounded-xl bg-surface border border-line shadow-sm p-5 flex flex-wrap items-center gap-4 ${className}`}>
      <span className="w-12 h-12 rounded-full bg-primary-soft text-primary flex items-center justify-center text-2xl shrink-0"><FiPlayCircle /></span>
      <div className="flex-1 min-w-[180px]">
        <p className="font-bold text-ink">Continue practice</p>
        <p className="text-sm text-ink-muted">{done} of {total} answered · {total - done} left</p>
        <div className="h-2 rounded-full bg-primary-soft mt-2 overflow-hidden">
          <div className="h-full bg-primary rounded-full" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div className="flex items-center gap-2 ml-auto">
        <button type="button" onClick={() => navigate("/user/practice", { state: { source: "resume" } })}
          className="rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold px-4 py-2">Resume</button>
        <button type="button" aria-label="Dismiss" onClick={() => { clearPracticeResume(); setSession(null); }}
          className="w-9 h-9 rounded-full text-ink-muted hover:bg-primary-soft flex items-center justify-center"><FiX /></button>
      </div>
    </div>
  );
}
