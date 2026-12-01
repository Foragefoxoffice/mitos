import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiAlertTriangle, FiCheckCircle, FiChevronDown, FiPlay } from "react-icons/fi";
import { PageHeader, StateView, Button, Badge } from "../../../components/ui";
import { fetchErrorBook, fetchTSResults } from "../../../utils/api";

// /user/error-book — every question the student got wrong, by subject →
// chapter → topic. "Practice" runs them on the practice page; answering one
// correctly removes it from the book. Test-series mistakes link to each
// test's own Error Book tab.
export default function ErrorBookPage() {
  const navigate = useNavigate();
  const userId = (() => { try { return localStorage.getItem("userId"); } catch { return null; } })();
  const [list, setList] = useState(null);
  const [tsResults, setTsResults] = useState([]);
  const [error, setError] = useState(null);
  const [subject, setSubject] = useState(null);
  const [open, setOpen] = useState({}); // chapter -> bool

  const load = async () => {
    setError(null);
    setList(null);
    try {
      const [eb, ts] = await Promise.all([fetchErrorBook(userId), fetchTSResults().catch(() => [])]);
      setList(Array.isArray(eb) ? eb : []);
      setTsResults((ts || []).filter((r) => r.wrong > 0));
    } catch {
      setError("Couldn't load your Error Book. Check your connection and try again.");
    }
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // subject -> chapter -> topic -> questions
  const tree = useMemo(() => {
    const t = {};
    (list || []).forEach((q) => {
      const s = q.subject || "Other";
      const c = q.chapterName || "Other";
      const tp = q.topicName || "Other";
      ((t[s] ||= {})[c] ||= {})[tp] ||= [];
      t[s][c][tp].push(q);
    });
    return t;
  }, [list]);
  const subjects = Object.keys(tree);
  const active = subject && tree[subject] ? subject : subjects[0];

  const practice = (questions) => navigate("/user/practice", { state: { source: "errorBook", questions } });
  const count = (obj) => Object.values(obj).reduce((n, v) => n + (Array.isArray(v) ? v.length : count(v)), 0);

  return (
    <div className="p-4 md:p-0 space-y-5">
      <PageHeader title="Error Book" subtitle="Questions you got wrong — practise them until they're gone" />

      {error ? (
        <StateView kind="error" icon={<FiAlertTriangle />} title="Couldn't load" message={error} action={<Button size="sm" onClick={load}>Try again</Button>} />
      ) : list === null ? (
        <StateView kind="loading" />
      ) : list.length === 0 && tsResults.length === 0 ? (
        <StateView kind="empty" icon={<FiCheckCircle className="text-green-600" />} title="No errors found!"
          message="Questions you answer wrongly in practice and tests will show up here." />
      ) : (
        <>
          {subjects.length > 0 && (
            <>
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => (
                  <button key={s} type="button" onClick={() => setSubject(s)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold ${active === s ? "bg-primary text-white" : "bg-primary-soft text-primary hover:bg-white"}`}>
                    {s} <span className="opacity-75">({count(tree[s])})</span>
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {Object.entries(tree[active] || {}).map(([chapter, topics]) => {
                  const all = Object.values(topics).flat();
                  const isOpen = !!open[chapter];
                  return (
                    <div key={chapter} className="bg-surface border border-line rounded-xl shadow-sm">
                      <div className="flex items-center gap-3 p-4">
                        <button type="button" onClick={() => setOpen((o) => ({ ...o, [chapter]: !o[chapter] }))}
                          aria-expanded={isOpen} className="flex-1 flex items-center gap-2 text-left min-w-0">
                          <FiChevronDown className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                          <span className="font-bold text-ink truncate">{chapter}</span>
                          <Badge tone="danger">{all.length}</Badge>
                        </button>
                        <Button size="sm" onClick={() => practice(all)}><FiPlay /> Practice</Button>
                      </div>
                      {isOpen && (
                        <div className="border-t border-line divide-y divide-line">
                          {Object.entries(topics).map(([topic, qs]) => (
                            <div key={topic} className="flex items-center gap-3 px-4 py-3 pl-10">
                              <span className="flex-1 text-sm text-ink min-w-0 truncate">{topic}</span>
                              <span className="text-xs text-ink-muted">{qs.length} wrong</span>
                              <Button size="sm" variant="secondary" onClick={() => practice(qs)}>Practice</Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tsResults.length > 0 && (
            <div className="space-y-2">
              <h2 className="font-bold text-ink">Test series</h2>
              {tsResults.map((r) => (
                <div key={r.id} className="bg-surface border border-line rounded-xl p-4 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-ink truncate">{r.test?.name || `Test ${r.testId}`}</p>
                    <p className="text-xs text-ink-muted truncate">{r.test?.package?.title}</p>
                  </div>
                  <Badge tone="danger">{r.wrong} wrong</Badge>
                  <Button size="sm" variant="secondary"
                    onClick={() => navigate(`/user/test-series/result/${r.testId}?tab=errors`, { state: { testName: r.test?.name } })}>
                    Review
                  </Button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
