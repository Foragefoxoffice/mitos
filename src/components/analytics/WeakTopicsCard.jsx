import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiAlertCircle, FiPlay } from "react-icons/fi";
import { weakTopics } from "./monthUtils";
import { fetchTopicById } from "../../utils/api";
import { useSelectedTopics } from "../../contexts/SelectedTopicsContext";
import { useSubscription } from "../../contexts/SubscriptionContext";
import PremiumPopup from "../PremiumPopup";
import { subjectDotClass } from "../results/ResultSummary";

const nameCache = new Map();

// Weak Topics (app: SubjectTabsRN "topic" mode) — per subject, worst wrong % first, with Practice.
export default function WeakTopicsCard({ results }) {
  const navigate = useNavigate();
  const { setSelectedTopics } = useSelectedTopics();
  const { isPremium } = useSubscription() || {};
  const rows = useMemo(() => weakTopics(results), [results]);
  const subjects = useMemo(() => [...new Set(rows.map((r) => r.subject))], [rows]);
  const [subject, setSubject] = useState(null);
  const [visible, setVisible] = useState(5);
  const [names, setNames] = useState({});
  const [locked, setLocked] = useState(false);
  const active = subject && subjects.includes(subject) ? subject : subjects[0];
  const list = rows.filter((r) => r.subject === active);
  const shown = list.slice(0, visible);

  // Web-taken tests store topicId only — look up names for rows on screen.
  useEffect(() => {
    let alive = true;
    shown.filter((r) => !r.name && r.topicId != null && !(r.topicId in names)).forEach((r) => {
      const p = nameCache.get(r.topicId) || fetchTopicById(r.topicId).then((t) => t?.name || t?.data?.name || null).catch(() => null);
      nameCache.set(r.topicId, p);
      p.then((n) => { if (alive) setNames((m) => ({ ...m, [r.topicId]: n })); });
    });
    return () => { alive = false; };
  }, [shown.map((r) => r.key).join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rows.length) return null;

  const practice = (r) => {
    if (!isPremium) { setLocked(true); return; }
    setSelectedTopics([r.topicId]);
    navigate("/user/practice", { state: { source: "topics" } });
  };

  return (
    <div className="bg-surface border border-line rounded-xl p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <FiAlertCircle className="text-red-600" />
        <h2 className="font-bold text-ink">Weak topics</h2>
      </div>
      <p className="text-sm text-ink-muted mb-4">Topics where you lose the most marks this month — practise them first</p>

      <div className="flex flex-wrap gap-2 mb-4">
        {subjects.map((s) => (
          <button key={s} type="button" onClick={() => { setSubject(s); setVisible(5); }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${active === s ? "bg-primary text-white" : "bg-primary-soft text-primary hover:bg-white"}`}>
            <span className={`w-2 h-2 rounded-full ${subjectDotClass(s)}`} />{s}
          </button>
        ))}
      </div>

      <div className="divide-y divide-line">
        {shown.map((r) => (
          <div key={r.key} className="py-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-ink truncate">{r.name || names[r.topicId] || (r.topicId != null ? `Topic #${r.topicId}` : "Unknown topic")}</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="h-1.5 flex-1 max-w-[220px] rounded-full bg-primary-soft overflow-hidden">
                  <div className="h-full bg-red-600" style={{ width: `${r.wrongPct}%` }} />
                </div>
                <span className="text-xs text-ink-muted shrink-0">{r.wrong} of {r.attempted} wrong · {r.wrongPct}%</span>
              </div>
            </div>
            {r.topicId != null && (
              <button type="button" onClick={() => practice(r)}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-semibold px-3 py-1.5">
                <FiPlay size={12} /> Practice
              </button>
            )}
          </div>
        ))}
      </div>
      {list.length > visible && (
        <button type="button" onClick={() => setVisible((v) => v + 5)} className="mt-2 text-sm font-semibold text-accent hover:underline">
          Show more ({list.length - visible})
        </button>
      )}
      {locked && <PremiumPopup onClose={() => setLocked(false)} />}
    </div>
  );
}
