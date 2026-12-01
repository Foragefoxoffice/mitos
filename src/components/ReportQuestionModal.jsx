import { Modal, Button, Field, inputClass } from "./ui";

// "Report Issue" popup shared by the practice and test pages (they each had
// their own copy). State lives in the page: { show, selectedOptions,
// additionalMessage, questionId } — this component only renders it.
export default function ReportQuestionModal({ reportModal, setReportModal, options, onSubmit }) {
  const close = () =>
    setReportModal({ show: false, selectedOptions: [], additionalMessage: "", questionId: null });

  const toggle = (option, checked) =>
    setReportModal((prev) => ({
      ...prev,
      selectedOptions: checked
        ? [...prev.selectedOptions, option]
        : prev.selectedOptions.filter((o) => o !== option),
    }));

  return (
    <Modal
      open={reportModal.show}
      onClose={close}
      title="Report issue"
      size="lg"
      // Button-only close: an outside click / Escape used to be impossible and
      // would now throw away a half-typed report.
      dismissible={false}
      footer={
        <>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button onClick={onSubmit}>Submit Report</Button>
        </>
      }
    >
      <p className="text-sm text-ink-muted mb-4">
        What seems to be the problem with this question? You can select multiple options.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        {options.map((option) => {
          const checked = reportModal.selectedOptions.includes(option);
          return (
            <label
              key={option}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                checked ? "bg-primary-soft border-primary text-primary" : "bg-surface border-line text-ink hover:bg-page"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => toggle(option, e.target.checked)}
                className="h-5 w-5 accent-primary"
              />
              <span className="flex-1">{option}</span>
            </label>
          );
        })}
      </div>
      <Field id="report-comments" label="Additional comments (optional)">
        <textarea
          id="report-comments"
          value={reportModal.additionalMessage}
          onChange={(e) => setReportModal((prev) => ({ ...prev, additionalMessage: e.target.value }))}
          placeholder="Tell us anything else you noticed..."
          rows={3}
          className={inputClass}
        />
      </Field>
    </Modal>
  );
}
