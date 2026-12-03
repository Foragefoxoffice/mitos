import { useEffect, useState } from "react";
import VideoModal from "../VideoModal";
import { openVideo } from "../../utils/youtube";
import { FiCheck, FiX, FiMinus, FiTarget, FiClock, FiChevronDown, FiPlayCircle } from "react-icons/fi";
import { Button } from "../ui";

// One result design for every test (normal tests + test series).
// Presentational only — callers pass plain numbers:
//   score, totalMarks, timeTaken ("m:ss"), correct, wrong, unanswered, accuracy
//   subjects: [{ name, correct, wrong, total }]   (total = questions in that subject)
//   types:    [{ name, attempted, correct, wrong }]
//   chapters: [{ id, name, subject, total, correct, wrong, unanswered, marks }] (utils/chapterBreakdown)
//   actions:  [{ label, onClick, variant?, icon? }]
// asModal renders it as a full-screen overlay (shown right after submitting).

/** Subject colour token by name (11th/12th share the subject family). */
export function subjectDotClass(name = "") {
  const n = String(name).toLowerCase();
  const twelve = n.includes("12");
  if (n.includes("phys")) return twelve ? "bg-phy12" : "bg-phy11";
  if (n.includes("chem")) return twelve ? "bg-chem12" : "bg-chem11";
  if (n.includes("bio") || n.includes("bot") || n.includes("zoo")) return twelve ? "bg-bio12" : "bg-bio11";
  return "bg-primary";
}

function headline(accuracy, attempted) {
  if (!attempted) return { title: "Test submitted", sub: "You didn't answer any questions this time." };
  if (accuracy >= 80) return { title: "Excellent work!", sub: "You're well prepared — keep the streak going." };
  if (accuracy >= 60) return { title: "Good job!", sub: "Solid attempt. Review the wrong ones to push higher." };
  if (accuracy >= 40) return { title: "Nice effort", sub: "Go through the answers to find your weak spots." };
  return { title: "Keep practising", sub: "Every test makes you better. Check the answers and try again." };
}

function ScoreRing({ score, totalMarks }) {
  const pct = totalMarks > 0 ? Math.max(0, Math.min(1, score / totalMarks)) : 0;
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative w-36 h-36 shrink-0">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-primary-soft" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="text-primary transition-all duration-700" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold text-ink leading-none">{score}</span>
        <span className="text-xs text-ink-muted mt-1">of {totalMarks} marks</span>
      </div>
    </div>
  );
}

function Stat({ icon, label, value, tone }) {
  const tones = {
    green: "bg-green-100 text-green-700",
    red: "bg-red-100 text-red-700",
    amber: "bg-amber-100 text-amber-700",
    primary: "bg-primary-soft text-primary",
  };
  return (
    <div className="bg-surface border border-line rounded-xl p-3 flex items-center gap-3">
      <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${tones[tone]}`}>{icon}</span>
      <div className="min-w-0">
        <div className="text-xl font-bold text-ink leading-tight">{value}</div>
        <div className="text-xs text-ink-muted">{label}</div>
      </div>
    </div>
  );
}

function SubjectRow({ name, correct = 0, wrong = 0, total }) {
  const marks = correct * 4 - wrong;
  const all = Math.max(total || 0, correct + wrong, 1);
  const pc = (correct / all) * 100;
  const pw = (wrong / all) * 100;
  return (
    <div className="py-3 border-b border-line last:border-0">
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="flex items-center gap-2 font-semibold text-ink min-w-0">
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${subjectDotClass(name)}`} />
          <span className="truncate">{name}</span>
        </span>
        <span className="text-sm font-bold text-primary shrink-0">{marks} marks</span>
      </div>
      <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden flex" aria-hidden="true">
        <div className="bg-green-600 h-full" style={{ width: `${pc}%` }} />
        <div className="bg-red-600 h-full" style={{ width: `${pw}%` }} />
      </div>
      <div className="flex gap-4 text-xs text-ink-muted mt-1.5">
        <span>{correct} correct</span>
        <span>{wrong} wrong</span>
        {total ? <span>{Math.max(0, total - correct - wrong)} unanswered</span> : null}
      </div>
    </div>
  );
}

export default function ResultSummary({
  title,
  score = 0,
  totalMarks = 0,
  timeTaken,
  correct = 0,
  wrong = 0,
  unanswered = 0,
  accuracy = 0,
  subjects = [],
  types = [],
  chapters = [],
  actions = [],
  videoUrl,
  asModal = false,
}) {
  const [showTypes, setShowTypes] = useState(false);
  const [video, setVideo] = useState(null); // solution video playing in-app
  const [allChapters, setAllChapters] = useState(false);

  // Popup mode: the page behind must not scroll — only the popup's middle does.
  useEffect(() => {
    if (!asModal) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [asModal]);
  const attempted = correct + wrong;
  const msg = headline(accuracy, attempted);

  // Buttons — pinned at the bottom of the popup, inline at the end of a page.
  const actionBar = actions.length > 0 || videoUrl ? (
    <div className="flex flex-col sm:flex-row flex-wrap gap-2">
      {videoUrl && (
        <a href={videoUrl} target="_blank" rel="noopener noreferrer"
          onClick={(e) => { e.preventDefault(); openVideo(videoUrl, "Solution video", setVideo); }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface text-primary font-semibold px-4 py-2.5 hover:bg-primary-soft">
          <FiPlayCircle /> Solution video
        </a>
      )}
      {actions.map((a) => (
        <Button key={a.label} variant={a.variant || "secondary"} onClick={a.onClick} className="sm:flex-1">
          {a.icon}{a.label}
        </Button>
      ))}
    </div>
  ) : null;

  const body = (
    <div className={`bg-page w-full overflow-hidden ${asModal ? "max-w-3xl rounded-2xl shadow-2xl max-h-[92vh] flex flex-col" : ""}`}>
      {/* Hero */}
      <div className="bg-surface border-b border-line px-5 md:px-8 py-6 flex flex-col sm:flex-row items-center gap-6 shrink-0">
        <ScoreRing score={score} totalMarks={totalMarks} />
        <div className="text-center sm:text-left min-w-0">
          {title && <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-1 truncate">{title}</p>}
          <h2 className="text-2xl md:text-3xl font-extrabold text-ink">{msg.title}</h2>
          <p className="text-sm text-ink-muted mt-1">{msg.sub}</p>
          <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold bg-primary-soft text-primary rounded-full px-3 py-1">
              <FiTarget /> {accuracy}% accuracy
            </span>
            {timeTaken && (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold bg-gray-100 text-ink rounded-full px-3 py-1">
                <FiClock /> {timeTaken} min
              </span>
            )}
          </div>
        </div>
      </div>

      <div className={`px-5 md:px-8 py-6 space-y-6 ${asModal ? "flex-1 min-h-0 overflow-y-auto overscroll-contain" : ""}`}>
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat icon={<FiCheck />} label="Correct" value={correct} tone="green" />
          <Stat icon={<FiX />} label="Wrong" value={wrong} tone="red" />
          <Stat icon={<FiMinus />} label="Unanswered" value={unanswered} tone="amber" />
          <Stat icon={<FiTarget />} label="Attempted" value={attempted} tone="primary" />
        </div>

        {/* Subjects */}
        {subjects.length > 0 && (
          <div className="bg-surface border border-line rounded-xl px-4 md:px-5 py-2">
            <p className="text-sm font-bold text-ink pt-3">By subject</p>
            {subjects.map((s) => <SubjectRow key={s.name} {...s} />)}
          </div>
        )}

        {/* Chapters — weakest first; 5 shown, rest on demand */}
        {chapters.length > 0 && (
          <div className="bg-surface border border-line rounded-xl px-4 md:px-5 py-2">
            <div className="flex items-center justify-between pt-3">
              <p className="text-sm font-bold text-ink">Chapter analysis</p>
              <span className="text-xs text-ink-muted">{chapters.length} chapters · weakest first</span>
            </div>
            {(allChapters ? chapters : chapters.slice(0, 5)).map((c) => {
              const pc = (c.correct / Math.max(c.total, 1)) * 100;
              const pw = (c.wrong / Math.max(c.total, 1)) * 100;
              return (
                <div key={c.id} className="py-3 border-b border-line last:border-0">
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${subjectDotClass(c.subject)}`} />
                      <span className="text-sm font-semibold text-ink truncate">{c.name}</span>
                    </span>
                    <span className={`text-sm font-bold shrink-0 ${c.marks < 0 ? "text-red-600" : "text-primary"}`}>{c.marks} marks</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 overflow-hidden flex" aria-hidden="true">
                    <div className="bg-green-600 h-full" style={{ width: `${pc}%` }} />
                    <div className="bg-red-600 h-full" style={{ width: `${pw}%` }} />
                  </div>
                  <div className="flex gap-4 text-xs text-ink-muted mt-1">
                    <span>{c.correct} correct</span>
                    <span>{c.wrong} wrong</span>
                    <span>{c.unanswered} unanswered</span>
                  </div>
                </div>
              );
            })}
            {chapters.length > 5 && (
              <button type="button" onClick={() => setAllChapters((v) => !v)}
                className="w-full py-3 text-sm font-semibold text-accent hover:underline">
                {allChapters ? "Show fewer" : `Show all ${chapters.length} chapters`}
              </button>
            )}
          </div>
        )}

        {/* Question types (collapsible) */}
        {types.length > 0 && (
          <div className="bg-surface border border-line rounded-xl">
            <button type="button" onClick={() => setShowTypes((v) => !v)} aria-expanded={showTypes}
              className="w-full flex items-center justify-between px-4 md:px-5 py-3.5 text-sm font-bold text-ink">
              Question type analysis
              <FiChevronDown className={`transition-transform ${showTypes ? "rotate-180" : ""}`} />
            </button>
            {showTypes && (
              <div className="px-4 md:px-5 pb-4 space-y-3">
                {types.map((t) => {
                  const acc = t.attempted ? Math.round((t.correct / t.attempted) * 100) : 0;
                  return (
                    <div key={t.name}>
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-ink truncate">{t.name}</span>
                        <span className="text-ink-muted shrink-0">
                          <span className="text-green-600 font-semibold">{t.correct}</span> /{" "}
                          <span className="text-red-600 font-semibold">{t.wrong}</span> · {acc}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-100 mt-1 overflow-hidden">
                        <div className="h-full bg-primary" style={{ width: `${acc}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {!asModal && actionBar}
      </div>
      {asModal && actionBar && (
        <div className="shrink-0 border-t border-line bg-surface px-5 md:px-8 py-4">{actionBar}</div>
      )}
    </div>
  );

  const player = <VideoModal video={video} onClose={() => setVideo(null)} />;
  if (!asModal) return <>{body}{player}</>;
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Your result">
      {body}
      {player}
    </div>
  );
}
