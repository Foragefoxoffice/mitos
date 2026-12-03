import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { FiAlertTriangle } from "react-icons/fi";
import { HiArrowSmallLeft } from "react-icons/hi2";
import { TestQuestion } from "../../../components/fulltest/TestQuestion";
import { TestSidebar } from "../../../components/fulltest/TestSidebar";
import { TestTimer } from "../../../components/fulltest/TestTimer";
import { TestNavigation } from "../../../components/fulltest/TestNavigation";
import { TestHeader } from "../../../components/fulltest/TestHeader";
import ReportQuestionModal from "../../../components/ReportQuestionModal";
import Notification from "../../../components/Notification";
import { Modal, Button, StateView } from "../../../components/ui";
import {
  fetchTSPlay, fetchTSPackages, fetchTSBundle, saveTSResult,
  fetchTSFavorites, addTSFavorite, removeTSFavorite, reportWrongQuestion,
} from "../../../utils/api";
import { mapPlayQuestion, scoreTestSeries, formatClock, summaryFromResult } from "../../../utils/testSeries";
import ResultSummary from "../../../components/results/ResultSummary";
import { FiEye, FiXCircle, FiArrowLeft } from "react-icons/fi";
import { favoriteIdSet } from "../../../utils/practice";
import { timerStartValue } from "../../../utils/testTimer";
import BuyModal from "./BuyModal";

const REPORT_OPTIONS = [
  "Wrong/Unclear Question",
  "Wrong/Unclear Option(s)",
  "Wrong/Blurry/No Image(s)",
  "Incorrect Answer Key",
  "Wrong/Unclear Solution",
];
const SUBJECT_ORDER = ["Physics", "Chemistry", "Biology"];
const baseSubject = (name) => String(name || "Subject").replace(/^\d+(th|rd|nd|st)\s/, "");

// /user/test-series/test/:testId — take a test-series test.
export default function PlayPage() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const userId = (() => { try { return localStorage.getItem("userId"); } catch { return null; } })();

  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [locked, setLocked] = useState(null); // { pkg, bundle } when TEST_LOCKED
  const [buyDismissed, setBuyDismissed] = useState(false);

  const [userAnswers, setUserAnswers] = useState({});
  const [visited, setVisited] = useState({});
  const [marked, setMarked] = useState({});
  const [subjectFilter, setSubjectFilter] = useState(null);
  const [index, setIndex] = useState(0);
  const [favorites, setFavorites] = useState(new Set());
  const [notification, setNotification] = useState(null);
  const [reportModal, setReportModal] = useState({ show: false, selectedOptions: [], additionalMessage: "", questionId: null });

  const [totalTime, setTotalTime] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const timeUpRef = useRef(false);
  const subjectSecondsRef = useRef({});
  const frozenElapsedRef = useRef(null);

  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState(null);
  const [done, setDone] = useState(false);
  const [finalResult, setFinalResult] = useState(null); // shown as the result popup
  const navRefs = useRef([]);

  /* ---------------- load ---------------- */
  const load = useCallback(async () => {
    setLoadError(null);
    setLocked(null);
    setTest(null);
    try {
      const data = await fetchTSPlay(testId);
      const qs = (data.questions || []).map(mapPlayQuestion);
      setTest(data);
      setQuestions(qs);
      const secs = (Number(data.duration) || 0) * 60;
      setTotalTime(secs);
      setTimeLeft(secs);
      if (qs[0]) setVisited({ [qs[0].id]: true });
    } catch (err) {
      if (err?.response?.data?.code === "TEST_LOCKED") {
        // Find the package so the Buy popup can show its price.
        const pkgId = err.response.data.packageId ?? location.state?.packageId;
        const [pkgs, bundle] = await Promise.all([fetchTSPackages().catch(() => []), fetchTSBundle()]);
        const pkg = (pkgs || []).find((p) => String(p.id) === String(pkgId)) || null;
        setLocked({ pkg, bundle });
        return;
      }
      setLoadError(err?.response?.status === 404 ? "This test isn't available." : "Couldn't load the test. Check your connection and try again.");
    }
  }, [testId, location.state]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!userId || !questions.length) return;
    fetchTSFavorites(userId).then((list) => setFavorites(favoriteIdSet(list))).catch(() => {});
  }, [userId, questions.length]);

  /* ---------------- subjects / filter ---------------- */
  const subjects = useMemo(() => {
    const map = new Map();
    questions.forEach((q) => {
      if (q.subjectId == null) return;
      const name = baseSubject(q.rawSubject);
      if (!map.has(name)) map.set(name, { id: name, name, originalIds: new Set() });
      map.get(name).originalIds.add(q.subjectId);
    });
    return [...map.values()].sort((a, b) => SUBJECT_ORDER.indexOf(a.name) - SUBJECT_ORDER.indexOf(b.name));
  }, [questions]);

  const filtered = useMemo(() => {
    if (!subjectFilter) return questions;
    const group = subjects.find((s) => s.id === subjectFilter);
    return group ? questions.filter((q) => group.originalIds.has(q.subjectId)) : questions;
  }, [questions, subjectFilter, subjects]);

  useEffect(() => { setIndex(0); }, [subjectFilter]);
  const current = filtered[index] || null;

  /* ---------------- timer (+ per-subject seconds) ---------------- */
  const started = !!test && questions.length > 0 && !done;
  useEffect(() => {
    if (!started) return undefined;
    const start = timerStartValue({ timeLeft, totalTime, timeUp: timeUpRef.current });
    if (start === null) return undefined;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          timeUpRef.current = true;
          setTimeout(() => submitRef.current?.(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  const currentSubjectRef = useRef(null);
  currentSubjectRef.current = current?.subjectId ?? null;
  useEffect(() => {
    if (!started) return undefined;
    const t = setInterval(() => {
      if (timeUpRef.current) return;
      const sid = currentSubjectRef.current;
      if (sid != null) subjectSecondsRef.current[sid] = (subjectSecondsRef.current[sid] || 0) + 1;
    }, 1000);
    return () => clearInterval(t);
  }, [started]);

  /* ---------------- leave guard ---------------- */
  useEffect(() => {
    if (!started) return undefined;
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [started]);

  // Browser Back / swipe-back during the test: stay, and ask "Leave test?".
  // A sentinel history entry absorbs the first Back press.
  const leavingRef = useRef(false);
  useEffect(() => {
    if (!started) return undefined;
    window.history.pushState({ tsSentinel: true }, "");
    const onPop = () => {
      if (leavingRef.current) return;
      window.history.pushState({ tsSentinel: true }, "");
      setConfirmLeave(true);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [started]);

  const leaveTest = () => {
    leavingRef.current = true;
    setDone(true);
    setConfirmLeave(false);
    navigate(location.state?.packageId ? `/user/test-series/${location.state.packageId}` : "/user/test-series", { replace: true });
  };

  /* ---------------- answering / navigation ---------------- */
  const handleAnswer = useCallback((qid, label) => {
    if (timeUpRef.current) return; // time is up — answers are final
    setUserAnswers((prev) => ({ ...prev, [qid]: label }));
    setVisited((prev) => ({ ...prev, [qid]: true }));
  }, []);

  const goTo = useCallback((i) => {
    setIndex(i);
    const q = filtered[i];
    if (q) setVisited((prev) => ({ ...prev, [q.id]: true }));
  }, [filtered]);

  const handleNext = useCallback(() => {
    if (index < filtered.length - 1) { goTo(index + 1); return; }
    if (subjectFilter) {
      const pos = subjects.findIndex((s) => s.id === subjectFilter);
      if (pos !== -1 && pos < subjects.length - 1) { setSubjectFilter(subjects[pos + 1].id); return; }
      setSubjectFilter(null); // back to all subjects
    }
  }, [index, filtered.length, goTo, subjectFilter, subjects]);

  const toggleMark = useCallback((qid) => {
    setMarked((prev) => ({ ...prev, [qid]: !prev[qid] }));
    setVisited((prev) => ({ ...prev, [qid]: true }));
  }, []);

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
      setReportModal({ show: false, selectedOptions: [], additionalMessage: "", questionId: null });
    } catch {
      setNotification({ type: "error", message: "Couldn't send the report. Try again." });
    }
  };

  /* ---------------- submit ---------------- */
  const submit = useCallback(async () => {
    setConfirmSubmit(false);
    if (submittingRef.current || !questions.length) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    if (frozenElapsedRef.current === null) frozenElapsedRef.current = totalTime - timeLeft;
    // Score over ALL questions — never just the filtered subject.
    const scored = scoreTestSeries(questions, userAnswers, subjectSecondsRef.current);
    try {
      await saveTSResult({
        testId: Number(testId),
        score: scored.score,
        totalMarks: scored.totalMarks,
        correct: scored.correct,
        wrong: scored.wrong,
        unanswered: scored.unanswered,
        accuracy: scored.accuracy,
        timeTaken: formatClock(frozenElapsedRef.current),
        userAnswers,
        resultsBySubject: scored.resultsBySubject,
        resultsByType: scored.resultsByType,
      });
      leavingRef.current = true;
      setDone(true);
      // Result popup over the test screen — same as the normal test.
      setFinalResult(summaryFromResult({
        ...scored,
        userAnswers,
        timeTaken: formatClock(frozenElapsedRef.current),
      }, questions));
    } catch {
      setSubmitError("Couldn't save your result. Check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [questions, userAnswers, testId, totalTime, timeLeft, navigate, location.state, test]);
  const submitRef = useRef(submit);
  submitRef.current = submit;

  /* ---------------- render ---------------- */
  if (locked) {
    return (
      <div className="min-h-screen bg-page px-4 py-10">
        <StateView kind="empty" title="This test is locked" message="Buy the test series to take this test."
          action={<Button onClick={() => navigate("/user/test-series")}>Back to test series</Button>} />
        <BuyModal open={!!locked.pkg && !buyDismissed} onClose={() => setBuyDismissed(true)} pkg={locked.pkg} bundle={locked.bundle}
          onPurchased={() => { setBuyDismissed(true); load(); }} />
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="min-h-screen bg-page px-4 py-10">
        <StateView kind="error" icon={<FiAlertTriangle />} title="Couldn't open the test" message={loadError}
          action={
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => navigate("/user/test-series")}>Back</Button>
              <Button onClick={load}>Try again</Button>
            </div>
          } />
      </div>
    );
  }
  if (!test) return <StateView kind="loading" />;
  if (!questions.length) {
    return <StateView kind="empty" title="No questions yet" message="This test has no questions yet."
      action={<Button onClick={() => navigate(-1)}>Back</Button>} />;
  }

  // Full-screen, same structure/classes as the normal test page (/user/test).
  return (
    <div className="px-4 sm:px-10 md:px-10 lg:px-20 pt-6">
      <TestHeader />
      <div className="flex items-center gap-3 mt-4 mb-2 min-w-0">
        <button type="button" aria-label="Leave test" onClick={() => setConfirmLeave(true)}
          className="w-9 h-9 shrink-0 rounded-full bg-surface border border-line text-primary flex items-center justify-center hover:bg-primary-soft">
          <HiArrowSmallLeft className="text-xl" />
        </button>
        <h1 className="font-bold text-ink text-lg md:text-xl truncate">{test.name}</h1>
      </div>

      <div className="test_containers">
        <div className="test_container1 relative">
          <TestTimer
            totalTime={totalTime}
            timeLeft={timeLeft}
            formatTime={formatClock}
            getUniqueSubjects={subjects}
            subjectFilter={subjectFilter}
            setSubjectFilter={setSubjectFilter}
            showSubmitConfirmationPopup={() => setConfirmSubmit(true)}
            showAnswer={false}
          />
          {current && (
            <TestQuestion
              question={current}
              userAnswers={userAnswers}
              handleAnswer={handleAnswer}
              currentQuestionIndex={index}
              filteredQuestions={filtered}
              toggleFavorite={toggleFavorite}
              isFavorite={favorites.has(current.id)}
              onShowAnswers={false}
              ai={{ sourceType: "test-series" }}
              onReportQuestion={() => setReportModal({ show: true, selectedOptions: [], additionalMessage: "", questionId: current.id })}
            />
          )}
          <TestNavigation
            currentQuestionIndex={index}
            filteredQuestions={filtered}
            handlePrevious={() => index > 0 && goTo(index - 1)}
            handleNext={handleNext}
            toggleMarkAsReview={toggleMark}
            markedQuestions={marked}
            question={current}
            getUniqueSubjects={subjects}
            subjectFilter={subjectFilter}
            onShowAnswers={false}
            onSubmit={() => setConfirmSubmit(true)}
            current={index}
          />
        </div>
        <div className="test_container2">
          <TestSidebar
            filteredQuestions={filtered}
            userAnswers={userAnswers}
            visitedQuestions={visited}
            markedQuestions={marked}
            handleQuestionNavigation={goTo}
            questionNavRefs={navRefs}
            onShowAnswers={false}
          />
        </div>
      </div>

      {submitError && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg bg-red-600 text-white rounded-xl shadow-lg px-4 py-3 flex items-center justify-between gap-3" role="alert">
          <span className="text-sm">{submitError}</span>
          <button type="button" onClick={submit} disabled={submitting}
            className="shrink-0 bg-white text-red-700 font-semibold text-sm px-3 py-1.5 rounded-lg disabled:opacity-60">
            {submitting ? "Saving…" : "Retry"}
          </button>
        </div>
      )}

      <Modal open={confirmSubmit} dismissible={false} size="sm" title="Submit test?"
        footer={<>
          <Button variant="secondary" onClick={() => setConfirmSubmit(false)} disabled={submitting}>Keep going</Button>
          <Button onClick={submit} loading={submitting}>Submit</Button>
        </>}>
        <p className="text-sm text-ink-muted">
          You answered {Object.keys(userAnswers).length} of {questions.length} questions. You can&apos;t change answers after submitting.
        </p>
      </Modal>

      <Modal open={confirmLeave} dismissible={false} size="sm" title="Leave test?"
        footer={<>
          <Button variant="secondary" onClick={() => setConfirmLeave(false)}>Stay</Button>
          <Button variant="danger" onClick={leaveTest}>Leave</Button>
        </>}>
        <p className="text-sm text-ink-muted">Your answers will be lost.</p>
      </Modal>

      {finalResult && (
        <ResultSummary
          asModal
          title={test.name}
          {...finalResult}
          videoUrl={location.state?.videoUrl || null}
          actions={[
            { label: "View answers", variant: "primary", icon: <FiEye />, onClick: () => navigate(`/user/test-series/result/${testId}?tab=answers`, { replace: true, state: { testName: test.name, videoUrl: location.state?.videoUrl || null, packageId: location.state?.packageId } }) },
            ...(finalResult.wrong > 0 ? [{ label: `Error Book (${finalResult.wrong})`, icon: <FiXCircle />, onClick: () => navigate(`/user/test-series/result/${testId}?tab=errors`, { replace: true, state: { testName: test.name, videoUrl: location.state?.videoUrl || null, packageId: location.state?.packageId } }) }] : []),
            { label: "Back to test series", icon: <FiArrowLeft />, onClick: () => navigate(location.state?.packageId ? `/user/test-series/${location.state.packageId}` : "/user/test-series", { replace: true }) },
          ]}
        />
      )}

      <ReportQuestionModal reportModal={reportModal} setReportModal={setReportModal} options={REPORT_OPTIONS} onSubmit={handleReport} />
      {notification && (
        <Notification message={notification.message} type={notification.type} onClose={() => setNotification(null)} />
      )}
    </div>
  );
}
