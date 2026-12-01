import { FiFileText } from "react-icons/fi";
import { Modal, Button } from "../../../components/ui";
import { assetUrl } from "../../../utils/testSeries";

// Shown before starting (or retaking) a test-series test.
export default function InstructionsModal({ open, test, onStart, onClose, isRetake = false }) {
  if (!test) return null;
  const count = test.totalQuestions || test._count?.questions || 0;
  const subjects = Array.isArray(test.subjectConfigs) ? test.subjectConfigs : [];
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={test.name}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={onStart}>{isRetake ? "Retake test" : "Start test"}</Button>
        </>
      }
    >
      <div className="grid grid-cols-3 gap-3 text-center mb-4">
        {[
          ["Questions", count],
          ["Duration", `${test.duration} min`],
          ["Max marks", count * 4],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-page border border-line py-3">
            <p className="text-lg font-bold text-ink">{value}</p>
            <p className="text-xs text-ink-muted">{label}</p>
          </div>
        ))}
      </div>

      {subjects.length > 0 && (
        <div className="mb-4">
          <p className="text-sm font-semibold text-ink mb-2">Subjects</p>
          <div className="flex flex-wrap gap-2">
            {subjects.map((s) => (
              <span key={s.id} className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary-soft text-primary">
                {s.subjectName} · {s.questionCount} Qs
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="text-sm font-semibold text-ink mb-1">Marking</p>
      <p className="text-sm text-ink-muted mb-3">+4 correct · −1 wrong · 0 unanswered</p>
      <ul className="text-sm text-ink-muted list-disc pl-5 space-y-1 mb-3">
        <li>The timer starts when you begin.</li>
        <li>The test submits automatically at 0:00.</li>
        <li>You can mark questions for review and come back to them.</li>
      </ul>

      {test.notesUrl && (
        <a href={assetUrl(test.notesUrl)} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
          <FiFileText /> Notes PDF
        </a>
      )}

      {isRetake && (
        <p className="mt-3 text-sm rounded-xl bg-amber-100 text-amber-800 px-3 py-2">
          Retaking replaces your previous result.
        </p>
      )}
    </Modal>
  );
}
