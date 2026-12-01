import React, { useState, useEffect, useContext, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { TestContext } from "@/contexts/TestContext";
import { FiClock, FiClipboard, FiCloud } from "react-icons/fi";
import { fetchResultByUser, fetchQuestionsByIds } from "@/utils/api";
import { mergeTests, idsToFetch, buildQuestions, filterSortTests, testType } from "@/utils/myTests";
import { Select, BackButton } from "@/components/ui";

const TEST_LABELS = {
  "full-portion": "Full Test",
  "portion-full-test": "Portion Test",
  "custom-test": "Custom Test",
};
const TYPE_FILTERS = [...Object.entries(TEST_LABELS), ["other", "Other"]];
const RANGES = [["all", "All time"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 3 months"]];
const SORTS = [["newest", "Newest first"], ["oldest", "Oldest first"], ["score-high", "Highest score"], ["score-low", "Lowest score"], ["accuracy-high", "Best accuracy"]];
const DEFAULT_VIEW = { type: "all", range: "all", sort: "newest" };

function normalizeToNEET(raw = "") {
  const s = String(raw).toLowerCase();
  if (s.includes("phys")) return "Physics";
  if (s.includes("chem")) return "Chemistry";
  if (s.includes("bio") || s.includes("bot") || s.includes("zoo")) return "Biology";
  return null;
}

function TestAnalyticsPopup({ test, onClose }) {
  const subjects = ["Physics", "Chemistry", "Biology"];
  const subjectColors = {
    Physics: "bg-phy11",
    Chemistry: "bg-chem11",
    Biology: "bg-bio11",
  };

  const subjectAgg = {
    Physics: { correct: 0, wrong: 0 },
    Chemistry: { correct: 0, wrong: 0 },
    Biology: { correct: 0, wrong: 0 },
  };

  Object.values(test.resultsBySubject || {}).forEach((r) => {
    const key = normalizeToNEET(r?.subjectName || r?.name || r?.subject || r?.title);
    if (key) {
      subjectAgg[key].correct += Number(r?.correct || 0);
      subjectAgg[key].wrong += Number(r?.wrong || 0);
    }
  });

  const processedSubjects = subjects.map((name) => ({
    name,
    marks: subjectAgg[name].correct * 4 - subjectAgg[name].wrong,
  }));

  return (
    <div className="fixed inset-0 z-50 bg-black/60 overflow-y-auto flex items-center justify-center p-4">
      <div className="bg-page rounded-2xl shadow-2xl w-full max-w-[600px] p-6">
        <h2 className="text-2xl font-bold text-accent mb-1">Analytics</h2>
        <p className="text-gray-400 text-sm mb-5">
          {new Date(test.date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>

        {/* Score + Time */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="border border-line rounded-xl py-4 px-4 bg-surface text-center shadow-sm">
            <p className="text-sm text-gray-500 font-medium">Overall Score</p>
            <p className="text-3xl font-bold text-accent">
              {test.score} <span className="text-lg text-gray-400">/ {test.totalMarks}</span>
            </p>
          </div>
          <div className="border border-gray-200 rounded-2xl py-4 px-4 bg-white text-center shadow-inner">
            <p className="text-sm text-gray-500 font-medium">Time Taken</p>
            <p className="text-3xl font-bold text-red-500">{test.timeTaken}</p>
          </div>
        </div>

        {/* Subject marks */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          {processedSubjects.map(({ name, marks }) => (
            <div
              key={name}
              className={`${subjectColors[name]} text-white flex flex-col items-center rounded-2xl py-4 px-2 font-semibold`}
            >
              <p className="text-base">{name}</p>
              <p className="text-2xl">{marks}</p>
            </div>
          ))}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-green-600 text-white rounded-xl py-3 text-center">
            <p className="text-sm">Correct</p>
            <p className="text-2xl font-bold">{test.correct}</p>
          </div>
          <div className="bg-red-600 text-white rounded-xl py-3 text-center">
            <p className="text-sm">Wrong</p>
            <p className="text-2xl font-bold">{test.wrong}</p>
          </div>
          <div className="bg-amber-600 text-white rounded-xl py-3 text-center">
            <p className="text-sm">Skipped</p>
            <p className="text-2xl font-bold">{test.unanswered}</p>
          </div>
          <div className="bg-primary-muted text-white rounded-xl py-3 text-center">
            <p className="text-sm">Accuracy</p>
            <p className="text-2xl font-bold">{test.accuracy}%</p>
          </div>
        </div>

        <div className="flex justify-center">
          <button
            onClick={onClose}
            className="bg-red-600 hover:bg-red-700 text-white px-10 py-2 rounded-xl font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MyTestsPage() {
  const navigate = useNavigate();
  const { setSavedTestData } = useContext(TestContext);
  const [tests, setTests] = useState([]);
  const [selectedTest, setSelectedTest] = useState(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  const [view, setView] = useState(DEFAULT_VIEW);
  const shown = useMemo(() => filterSortTests(tests, view), [tests, view]);
  const presentTypes = useMemo(() => new Set(tests.map(testType)), [tests]);
  const filtered = view.type !== "all" || view.range !== "all";

  const [opening, setOpening] = useState(false);
  const [openError, setOpenError] = useState(null);

  // This browser's tests first, then merge the server's (incl. tests taken in the app).
  useEffect(() => {
    let alive = true;
    let stored = [];
    try { stored = JSON.parse(localStorage.getItem("myTests") || "[]"); } catch { stored = []; }
    setTests(stored);
    const uid = (() => { try { return localStorage.getItem("userId"); } catch { return null; } })();
    if (uid) {
      fetchResultByUser(uid)
        .then((res) => { if (alive) setTests(mergeTests(stored, Array.isArray(res?.data) ? res.data : [])); })
        .catch(() => {}); // 404 = no server results
    }
    return () => { alive = false; };
  }, []);

  // Server-only tests carry answers but not the questions — fetch them once.
  const withQuestions = async (test) => {
    if (test.questions?.length) return test;
    setOpening(true);
    setOpenError(null);
    try {
      const ids = idsToFetch(test);
      const fetched = ids.length ? await fetchQuestionsByIds(ids) : [];
      const questions = buildQuestions(test, Array.isArray(fetched) ? fetched : []);
      if (!questions.length) throw new Error("empty");
      const full = { ...test, questions };
      setTests((list) => list.map((t) => (t.id === test.id ? full : t)));
      setSelectedTest(full);
      return full;
    } catch {
      setOpenError("Couldn't load this test's questions. Check your connection and try again.");
      return null;
    } finally {
      setOpening(false);
    }
  };

  const handleTestClick = (test) => {
    setSelectedTest(test);
    setOpenError(null);
    setShowActionModal(true);
  };

  const handleReattempt = async () => {
    const test = await withQuestions(selectedTest);
    if (!test) return;
    setShowActionModal(false);
    setSavedTestData({
      mode: "reattempt",
      questions: test.questions,
      testName: test.testName || "custom-test",
    });
    navigate("/user/test");
  };

  const handleViewAnswers = async () => {
    const test = await withQuestions(selectedTest);
    if (!test) return;
    setShowActionModal(false);
    setSavedTestData({
      mode: "view-answers",
      questions: test.questions,
      userAnswers: test.userAnswers,
      testName: test.testName || "custom-test",
    });
    navigate("/user/test");
  };

  const handleAnalytics = () => {
    setShowActionModal(false);
    setShowAnalytics(true);
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 pt-6 pb-10">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <BackButton onClick={() => navigate("/user/dashboard")} />
        <div className="flex items-center gap-2">
          <FiClipboard size={20} className="text-primary" />
          <h1 className="text-xl md:text-2xl font-bold text-ink">My Tests</h1>
        </div>
      </div>

      {tests.length === 0 ? (
        <div className="text-center py-20">
          <FiClipboard size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 text-lg font-medium">No tests attempted yet</p>
          <p className="text-gray-400 text-sm mt-1">
            Complete a test from the dashboard to see it here.
          </p>
          <button
            onClick={() => navigate("/user/dashboard/test/portions")}
            className="mt-6 bg-primary text-white px-6 py-2 rounded-xl font-semibold hover:bg-primary-hover transition-colors"
          >
            Start a Test
          </button>
        </div>
      ) : (
        <>
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="flex flex-wrap gap-2">
            {[["all", "All"], ...TYPE_FILTERS.filter(([k]) => presentTypes.has(k))].map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setView((v) => ({ ...v, type: k }))}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold border transition ${
                  view.type === k ? "bg-primary text-white border-primary" : "bg-surface text-ink border-line hover:bg-primary-soft"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <Select
              size="sm"
              aria-label="Date range"
              className="w-40"
              value={view.range}
              onChange={(range) => setView((v) => ({ ...v, range }))}
              options={RANGES.map(([value, label]) => ({ value, label }))}
            />
            <Select
              size="sm"
              aria-label="Sort by"
              className="w-44"
              value={view.sort}
              onChange={(sort) => setView((v) => ({ ...v, sort }))}
              options={SORTS.map(([value, label]) => ({ value, label }))}
            />
          </div>
        </div>
        <p className="text-sm text-ink-muted mb-3">
          {filtered ? `Showing ${shown.length} of ${tests.length} tests` : `${tests.length} test${tests.length === 1 ? "" : "s"}`}
          {filtered && (
            <button type="button" onClick={() => setView((v) => ({ ...DEFAULT_VIEW, sort: v.sort }))} className="ml-3 font-semibold text-primary hover:underline">
              Clear filters
            </button>
          )}
        </p>
        {shown.length === 0 && (
          <div className="rounded-xl border border-line bg-surface p-8 text-center">
            <p className="font-semibold text-ink">No tests match these filters</p>
            <p className="text-sm text-ink-muted mt-1">Try a different type or date range.</p>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {shown.map((test) => (
            <div
              key={test.id}
              onClick={() => handleTestClick(test)}
              className="bg-surface rounded-xl shadow-sm border border-line p-5 cursor-pointer hover:shadow-md hover:border-primary/40 transition-all"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <span className="bg-primary-soft text-primary text-xs font-semibold px-3 py-1 rounded-full">
                    {TEST_LABELS[test.testName] || "Test"}
                  </span>
                  <p className="text-xs text-gray-400 mt-1.5">
                    {new Date(test.date).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-primary">{test.score}</p>
                  <p className="text-xs text-gray-400">/ {test.totalMarks}</p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center text-xs mb-3">
                <div className="bg-green-50 rounded-lg py-2">
                  <p className="text-green-600 font-bold text-base">{test.correct}</p>
                  <p className="text-gray-500">Correct</p>
                </div>
                <div className="bg-red-50 rounded-lg py-2">
                  <p className="text-red-600 font-bold text-base">{test.wrong}</p>
                  <p className="text-gray-500">Wrong</p>
                </div>
                <div className="bg-amber-50 rounded-lg py-2">
                  <p className="text-amber-600 font-bold text-base">{test.unanswered}</p>
                  <p className="text-gray-500">Skipped</p>
                </div>
                <div className="bg-primary-soft rounded-lg py-2">
                  <p className="text-primary-muted font-bold text-base">{test.accuracy}%</p>
                  <p className="text-gray-500">Accuracy</p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <FiClock size={11} />
                  {test.timeTaken} min
                </span>
                <span>•</span>
                <span>{test.questions?.length || test.questionCount || 0} Questions</span>
                {test.fromServer && (
                  <span className="inline-flex items-center gap-1" title="Saved to your account (e.g. taken in the app)">
                    • <FiCloud size={11} /> Synced
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        </>
      )}

      {/* Action Modal */}
      {showActionModal && selectedTest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="text-xl font-bold text-accent mb-1">
              {TEST_LABELS[selectedTest.testName] || "Test"}
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              Score: {selectedTest.score}/{selectedTest.totalMarks} &nbsp;•&nbsp;{" "}
              {new Date(selectedTest.date).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </p>

            {openError && <p className="text-sm text-red-600 mb-3" role="alert">{openError}</p>}
            {opening && <p className="text-sm text-ink-muted mb-3">Loading questions…</p>}
            <div className="flex flex-col gap-3">
              <button
                disabled={opening}
                onClick={handleReattempt}
                className="w-full bg-primary text-white rounded-xl py-3 font-semibold hover:bg-primary-hover transition-colors"
              >
                🔄 Re-attempt Test
              </button>
              <button
                disabled={opening}
                onClick={handleViewAnswers}
                className="w-full bg-surface border border-line text-primary rounded-xl py-3 font-semibold hover:bg-primary-soft transition-colors"
              >
                👁 View Answers
              </button>
              <button
                onClick={handleAnalytics}
                className="w-full bg-surface border border-line text-primary rounded-xl py-3 font-semibold hover:bg-primary-soft transition-colors"
              >
                📊 Analytics Score
              </button>
              <button
                onClick={() => setShowActionModal(false)}
                className="w-full border border-gray-300 text-gray-600 rounded-xl py-3 font-semibold hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analytics Popup */}
      {showAnalytics && selectedTest && (
        <TestAnalyticsPopup
          test={selectedTest}
          onClose={() => setShowAnalytics(false)}
        />
      )}
    </div>
  );
}
