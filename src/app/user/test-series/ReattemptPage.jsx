import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiAlertTriangle, FiCheckCircle } from "react-icons/fi";
import { TestQuestion } from "../../../components/fulltest/TestQuestion";
import { PageHeader, StateView, Button } from "../../../components/ui";
import { fetchTSResult, reattemptTS } from "../../../utils/api";
import FullScreenShell from "./FullScreenShell";


// /user/test-series/result/:testId/reattempt — answer only the wrong ones
// again (no timer). The backend merges the new answers and re-scores.
export default function ReattemptPage() {
  const { testId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [summary, setSummary] = useState(null); // { cleared, total }

  const load = useCallback(async () => {
    setError(null);
    try { setData(await fetchTSResult(testId)); }
    catch { setError("Couldn't load your wrong answers. Check your connection and try again."); }
  }, [testId]);
  useEffect(() => { load(); }, [load]);

  const wrong = useMemo(() => {
    const prev = data?.userAnswers || {};
    return (data?.questions || [])
      .filter((q) => prev[String(q.id)] && prev[String(q.id)] !== q.correctOption)
      .map((q) => ({ ...q, subject: q.subject || q.rawSubject }));
  }, [data]);

  const current = wrong[index] || null;
  const answeredCount = Object.keys(answers).length;

  const submit = async () => {
    if (saving || answeredCount === 0) return;
    setSaving(true);
    setSaveError(null);
    try {
      await reattemptTS(testId, answers);
      const cleared = wrong.filter((q) => answers[q.id] === q.correctOption).length;
      setSummary({ cleared, total: wrong.length });
    } catch {
      setSaveError("Couldn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const back = () => navigate(`/user/test-series/result/${testId}?tab=errors`, { replace: true });

  if (error) {
    return <FullScreenShell><StateView kind="error" icon={<FiAlertTriangle />} title="Couldn't load" message={error}
      action={<Button size="sm" onClick={load}>Try again</Button>} /></FullScreenShell>;
  }
  if (!data) return <FullScreenShell><StateView kind="loading" /></FullScreenShell>;

  if (summary) {
    return (
      <FullScreenShell>
        <StateView kind="empty" icon={<FiCheckCircle className="text-green-600" />}
          title={`${summary.cleared} of ${summary.total} now correct`}
          message="Your result has been updated with your new answers."
          action={<Button onClick={back}>Back to result</Button>} />
      </FullScreenShell>
    );
  }

  if (wrong.length === 0) {
    return <FullScreenShell><StateView kind="empty" title="No wrong answers 🎉" action={<Button onClick={back}>Back</Button>} /></FullScreenShell>;
  }

  return (
    <FullScreenShell><div className="space-y-4">
      <PageHeader title="Reattempt wrong answers" subtitle={`Question ${index + 1} of ${wrong.length} · ${answeredCount} answered`} onBack={back} />
      {current && (
        <TestQuestion
          question={current}
          userAnswers={answers}
          handleAnswer={(qid, label) => setAnswers((prev) => ({ ...prev, [qid]: label }))}
          currentQuestionIndex={index}
          filteredQuestions={wrong}
          toggleFavorite={undefined}
          isFavorite={false}
          onShowAnswers={false}
          ai={{ sourceType: "test-series" }}
          onReportQuestion={undefined}
        />
      )}
      {saveError && <p className="text-sm text-red-600" role="alert">{saveError}</p>}
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="secondary" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>Previous</Button>
        {index < wrong.length - 1 ? (
          <Button onClick={() => setIndex((i) => i + 1)}>Next</Button>
        ) : (
          <Button onClick={submit} loading={saving} disabled={answeredCount === 0}>Submit answers</Button>
        )}
      </div>
    </div></FullScreenShell>
  );
}
