import { FiClock } from "react-icons/fi";
import { subjectTime, formatSeconds } from "./monthUtils";

const BAR = { Physics: "bg-phy11", Chemistry: "bg-chem11", Biology: "bg-bio11" };

// "How you spend your test time" — Physics / Chemistry / Biology split.
export default function TimeDistribution({ results }) {
  const data = subjectTime(results);
  if (!data) return null;
  return (
    <div className="bg-surface border border-line rounded-xl p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <FiClock className="text-primary" />
        <h2 className="font-bold text-ink">Time distribution</h2>
        <span className="ml-auto text-sm text-ink-muted">{formatSeconds(data.total)} total</span>
      </div>
      <p className="text-sm text-ink-muted mb-4">How you spend your test time this month</p>
      <div className="h-3 rounded-full overflow-hidden flex bg-primary-soft mb-4" aria-hidden="true">
        {data.subjects.map((s) => <div key={s.name} className={BAR[s.name]} style={{ width: `${s.pct}%` }} />)}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {data.subjects.map((s) => (
          <div key={s.name} className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <span className={`w-2.5 h-2.5 rounded-full ${BAR[s.name]}`} />{s.name}
            </div>
            <p className="text-lg font-bold text-ink">{s.pct}%</p>
            <p className="text-xs text-ink-muted">{formatSeconds(s.seconds)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
