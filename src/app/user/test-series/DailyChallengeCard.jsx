import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiZap, FiClock, FiHelpCircle } from "react-icons/fi";
import { fetchTSDailyChallenge } from "../../../utils/api";

// "Today's Challenge" — newest test of the admin-flagged Daily Challenge
// package. Renders nothing when there is none (or for guests / on error).
export default function DailyChallengeCard({ className = "" }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let alive = true;
    const hasToken = (() => { try { return !!localStorage.getItem("token"); } catch { return false; } })();
    if (!hasToken) return undefined;
    fetchTSDailyChallenge()
      .then((d) => { if (alive && d?.test) setData(d); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!data) return null;
  const { test, packageId, isToday } = data;

  return (
    <div className={`rounded-xl bg-gradient-to-br from-primary to-primary-muted text-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm ${className}`}>
      <div className="min-w-0">
        <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide bg-white/20 rounded-full px-2.5 py-0.5">
          <FiZap /> {isToday ? "Today's challenge" : "Latest challenge"}
        </span>
        <p className="mt-2 text-lg font-bold truncate text-white">{test.name}</p>
        <p className="text-sm text-white/80 flex flex-wrap gap-4 mt-1">
          <span className="inline-flex items-center gap-1"><FiHelpCircle /> {test.totalQuestions} questions</span>
          <span className="inline-flex items-center gap-1"><FiClock /> {test.duration} min</span>
        </p>
      </div>
      <Link
        to={`/user/test-series/${packageId}?open=${test.id}`}
        className="shrink-0 rounded-xl bg-white text-primary font-semibold px-5 py-2.5 hover:bg-primary-soft"
      >
        Start challenge
      </Link>
    </div>
  );
}
