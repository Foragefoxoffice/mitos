import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FiAlertTriangle, FiPlayCircle, FiRepeat } from "react-icons/fi";
import { TestQuestion } from "../../../components/fulltest/TestQuestion";
import { TestSidebar } from "../../../components/fulltest/TestSidebar";
import { PageHeader, StateView, Button } from "../../../components/ui";
import ResultSummary from "../../../components/results/ResultSummary";
import { summaryFromResult } from "../../../utils/testSeries";
import FullScreenShell from "./FullScreenShell";
import { fetchTSResult, fetchTSFavorites, addTSFavorite, removeTSFavorite, reportWrongQuestion } from "../../../utils/api";
import ReportQuestionModal from "../../../components/ReportQuestionModal";
import Notification from "../../../components/Notification";
import { favoriteIdSet } from "../../../utils/practice";

const REPORT_OPTIONS = [
  "Wrong/Unclear Question",
  "Wrong/Unclear Option(s)",
  "Wrong/Blurry/No Image(s)",
  "Incorrect Answer Key",
  "Wrong/Unclear Solution",
];
const EMPTY_REPORT = { show: false, selectedOptions: [], additionalMessage: "", questionId: null };

const TABS = [
  ["analytics", "Analytics"],
  ["answers", "Answers"],
  ["errors", "Error Book"],
];

const noop = () => {};

// /user/test-series/result/:testId?tab=analytics|answers|errors
export default function ResultPage() {
  const { testId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.some(([k]) => k === searchParams.get("tab")) ? searchParams.get("tab") : "analytics";
  const navigate = useNavigate();
  const location = useLocation();

  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const videoUrl = location.state?.videoUrl || null;
  const [index, setIndex] = useState(0);
  const navRefs = useRef([]);
  const userId = (() => { try { return localStorage.getItem("userId"); } catch { return null; } })();
  const [favorites, setFavorites] = useState(new Set());
  const [reportModal, setReportModal] = useState(EMPTY_REPORT);
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    if (userId) fetchTSFavorites(userId).then((list) => setFavorites(favoriteIdSet(list))).catch(() => {});
  }, [userId]);

  const toggleFavorite = useCallback(async (qid) => {
    if (!userId) return;
    const isFav = favorites.has(qid);
    try {
      if (isFav) await removeTSFavorite(userId, qid); else await addTSFavorite(userId, qid);
      setFavorites((prev) => { const n = new Set(prev); isFav ? n.delete(qid) : n.add(qid); return n; });
      setNotification({ type: "success", message: isFav ? "Removed from favourites" : "Added to favourites" });
    } catch {
      setNotification({ type: "error", message: "Couldn't update favourites. Try again." });
    }
  }, [favorites, userId]);

  const handleReport = async () => {
    const { questionId, selectedOptions, additionalMessage } = reportModal;
    const reason = [...selectedOptions, additionalMessage].filter(Boolean).join(" | ");
    if (!reason) { setNotification({ type: "error", message: "Pick a reason or add a comment." }); return; }
    try {
      await reportWrongQuestion(questionId, reason, "test-series");
      setNotification({ type: "success", message: "Thanks — we'll review this question." });
      setReportModal(EMPTY_REPORT);
    } catch {
      setNotification({ type: "error", message: "Couldn't send the report. Try again." });
    }
  };

  const load = useCallback(async () => {
    setError(null);
    setData(null);
    try {
      setData(await fetchTSResult(testId));
    } catch (err) {
      setError(err?.response?.status === 404 ? "none" : "Couldn't load your result. Check your connection and try again.");
    }
  }, [testId]);

  useEffect(() => { load(); }, [load]);

  const questions = useMemo(() => (data?.questions || []).map((q) => ({ ...q, subject: q.subject || q.rawSubject })), [data]);
  const answers = useMemo(() => data?.userAnswers || {}, [data]);
  const wrongQuestions = useMemo(
    () => questions.filter((q) => answers[String(q.id)] && answers[String(q.id)] !== q.correctOption),
    [questions, answers]
  );

  // Test name + solution video come from the page that opened this result
  // (the saved result itself has neither).
  const testName = location.state?.testName || null;

  const setTab = (k) => { setIndex(0); setSearchParams({ tab: k }, { replace: true }); };

  if (error === "none") {
    return (
      <FullScreenShell>
        <StateView kind="empty" title="No result yet" message="Take this test to see your result here."
          action={<Button onClick={() => navigate(-1)}>Back</Button>} />
      </FullScreenShell>
    );
  }
  if (error) {
    return (
      <FullScreenShell>
        <StateView kind="error" icon={<FiAlertTriangle />} title="Couldn't load" message={error}
          action={<Button size="sm" onClick={load}>Try again</Button>} />
      </FullScreenShell>
    );
  }
  if (!data) return <FullScreenShell><StateView kind="loading" /></FullScreenShell>;

  const subjects = Object.values(data.resultsBySubject || {});
  const types = Object.values(data.resultsByType || {});
  const reviewList = tab === "errors" ? wrongQuestions : questions;
  const current = reviewList[index] || null;

  return (
    <FullScreenShell>
    <div className="space-y-5">
      <PageHeader title="Your result" subtitle={testName || undefined} onBack={() => navigate("/user/test-series")} />

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
              tab === k ? "bg-primary text-white" : "bg-primary-soft text-primary hover:bg-white hover:shadow-sm"
            }`}>
            {label}{k === "errors" ? ` (${wrongQuestions.length})` : ""}
          </button>
        ))}
      </div>

      {tab === "analytics" && (
        <div className="rounded-2xl overflow-hidden border border-line shadow-sm">
          <ResultSummary
            {...summaryFromResult(data, questions)}
            videoUrl={videoUrl}
            actions={[
              { label: "View answers", variant: "primary", onClick: () => setTab("answers") },
              ...(wrongQuestions.length > 0 ? [{ label: `Error Book (${wrongQuestions.length})`, onClick: () => setTab("errors") }] : []),
            ]}
          />
        </div>
      )}

      {(tab === "answers" || tab === "errors") && (
        reviewList.length === 0 ? (
          <StateView kind="empty" title={tab === "errors" ? "No wrong answers 🎉" : "No questions"}
            message={tab === "errors" ? "You got every attempted question right." : undefined} />
        ) : (
          <>
            {tab === "errors" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary-soft p-4">
                <p className="text-sm text-primary font-semibold">
                  {wrongQuestions.length} wrong answer{wrongQuestions.length === 1 ? "" : "s"}. Try them again to improve your score.
                </p>
                <Button size="sm" onClick={() => navigate(`/user/test-series/result/${testId}/reattempt`)}>
                  <FiRepeat /> Reattempt wrong answers
                </Button>
              </div>
            )}
            <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] gap-8">
              <div className="min-w-0">
                {current && (
                  <TestQuestion
                    question={current}
                    userAnswers={answers}
                    handleAnswer={noop}
                    currentQuestionIndex={index}
                    filteredQuestions={reviewList}
                    toggleFavorite={userId ? toggleFavorite : undefined}
                    isFavorite={favorites.has(current.id)}
                    onShowAnswers
                    ai={{ sourceType: "test-series" }}
                    onReportQuestion={() => setReportModal({ ...EMPTY_REPORT, show: true, questionId: current.id })}
                  />
                )}
                <div className="flex justify-between mt-4">
                  <Button variant="secondary" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>Previous</Button>
                  <Button disabled={index >= reviewList.length - 1} onClick={() => setIndex((i) => i + 1)}>Next</Button>
                </div>
              </div>
              <div className="bg-surface border border-line rounded-xl p-4 h-fit">
                <TestSidebar
                  filteredQuestions={reviewList}
                  userAnswers={answers}
                  visitedQuestions={{}}
                  markedQuestions={{}}
                  handleQuestionNavigation={setIndex}
                  questionNavRefs={navRefs}
                  onShowAnswers
                  current={index}
                />
              </div>
            </div>
          </>
        )
      )}
    <ReportQuestionModal reportModal={reportModal} setReportModal={setReportModal} options={REPORT_OPTIONS} onSubmit={handleReport} />
    {notification && <Notification {...notification} onClose={() => setNotification(null)} />}
    </div>
    </FullScreenShell>
  );
}
