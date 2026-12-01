import { useState } from "react";
import { FiInbox, FiAlertTriangle } from "react-icons/fi";
import { Button, Card, PageHeader, Modal, Field, Badge, StateView, inputClass } from "../../components/ui";
import ResultSummary from "../../components/results/ResultSummary";

// Hidden review page (/ui-kit, not in any menu): every shared component and
// colour token in one place, to check the web app's single style.
const TOKENS = [
  ["primary", "bg-primary"], ["primary-hover", "bg-primary-hover"], ["primary-soft", "bg-primary-soft"],
  ["primary-muted", "bg-primary-muted"], ["accent", "bg-accent"], ["page", "bg-page"],
  ["surface", "bg-surface"], ["line", "bg-line"], ["ink", "bg-ink"], ["ink-muted", "bg-ink-muted"],
];

export default function UiKitPage() {
  const [open, setOpen] = useState(null); // "normal" | "locked" | null
  const [loading, setLoading] = useState(false);

  return (
    <div className="min-h-screen bg-page p-5 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <PageHeader title="UI kit" subtitle="Shared components and colour tokens for the web app" onBack={() => window.history.back()}
          actions={<Badge tone="primary">v1</Badge>} />

        <Card>
          <h2 className="font-bold text-ink mb-3">Colours</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {TOKENS.map(([name, cls]) => (
              <div key={name} className="text-sm">
                <div className={`h-12 rounded-xl border border-line ${cls}`} />
                <p className="mt-1 text-ink-muted">{name}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-bold text-ink mb-3">Buttons</h2>
          <div className="flex flex-wrap gap-2 items-center">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Delete</Button>
            <Button size="sm">Small</Button>
            <Button size="lg">Large</Button>
            <Button disabled>Disabled</Button>
            <Button loading={loading} onClick={() => { setLoading(true); setTimeout(() => setLoading(false), 1500); }}>
              {loading ? "Saving…" : "Click: loading"}
            </Button>
          </div>
          <p className="mt-3 text-sm">Links use the accent: <a href="#ui" className="text-accent font-semibold hover:underline">View details →</a></p>
        </Card>

        <Card>
          <h2 className="font-bold text-ink mb-3">Badges</h2>
          <div className="flex flex-wrap gap-2">
            <Badge>Neutral</Badge><Badge tone="primary">Premium</Badge><Badge tone="success">Completed</Badge>
            <Badge tone="warning">Trial ends soon</Badge><Badge tone="danger">Trial expired</Badge>
          </div>
        </Card>

        <Card>
          <h2 className="font-bold text-ink mb-3">Form fields</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <Field id="kit-name" label="Full name" hint="Shown on your profile." required>
              <input id="kit-name" className={inputClass} placeholder="Your name" />
            </Field>
            <Field id="kit-phone" label="Phone" error="Enter a valid 10-digit number.">
              <input id="kit-phone" className={inputClass} defaultValue="12345" />
            </Field>
          </div>
        </Card>

        <Card>
          <h2 className="font-bold text-ink mb-3">Popups</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setOpen("normal")}>Open popup</Button>
            <Button variant="secondary" onClick={() => setOpen("locked")}>Open confirm (must answer)</Button>
          </div>
        </Card>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-ink">Test result (sample data)</h2>
            <Button size="sm" variant="secondary" onClick={() => setOpen("result")}>Open as popup</Button>
          </div>
          <div className="rounded-2xl overflow-hidden border border-line shadow-sm">
            <ResultSummary
              title="Weekly Ranker Test-01 [09 Aug 2026]"
              score={412} totalMarks={720} timeTaken="142:30"
              correct={112} wrong={36} unanswered={32} accuracy={76}
              subjects={[
                { name: "Physics", correct: 28, wrong: 12, total: 45 },
                { name: "Chemistry", correct: 30, wrong: 10, total: 45 },
                { name: "Biology", correct: 54, wrong: 14, total: 90 },
              ]}
              types={[
                { name: "Theoretical & Factual Questions", attempted: 80, correct: 64, wrong: 16 },
                { name: "Numerical Questions", attempted: 38, correct: 24, wrong: 14 },
              ]}
              videoUrl="https://www.youtube.com/"
              actions={[{ label: "View answers", variant: "primary", onClick: () => {} }, { label: "Error Book (36)", onClick: () => {} }]}
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <StateView kind="loading" />
          <StateView kind="empty" icon={<FiInbox />} title="No favourites yet" message="Tap the heart on a question to save it here." />
          <StateView kind="error" icon={<FiAlertTriangle />} title="Couldn't load" message="Check your connection and try again."
            action={<Button size="sm">Try again</Button>} />
        </div>
      </div>

      {open === "result" && (
        <ResultSummary asModal title="Sample test" score={412} totalMarks={720} timeTaken="142:30"
          correct={112} wrong={36} unanswered={32} accuracy={76}
          subjects={[{ name: "Physics", correct: 28, wrong: 12, total: 45 }, { name: "Chemistry", correct: 30, wrong: 10, total: 45 }, { name: "Biology", correct: 54, wrong: 14, total: 90 }]}
          types={[{ name: "Theoretical & Factual Questions", attempted: 80, correct: 64, wrong: 16 }, { name: "Numerical Questions", attempted: 38, correct: 24, wrong: 14 }, { name: "Assertion & Reason", attempted: 20, correct: 12, wrong: 6 }, { name: "Match the Following", attempted: 10, correct: 6, wrong: 4 }]}
          actions={[{ label: "View answers", variant: "primary", onClick: () => setOpen(null) }, { label: "Close", onClick: () => setOpen(null) }]} />
      )}
      <Modal open={open === "normal"} onClose={() => setOpen(null)} title="Report question"
        footer={<><Button variant="secondary" onClick={() => setOpen(null)}>Cancel</Button><Button onClick={() => setOpen(null)}>Send</Button></>}>
        <p className="text-sm text-ink-muted">Escape, the ✕ or clicking outside closes this popup.</p>
      </Modal>
      <Modal open={open === "locked"} onClose={() => setOpen(null)} title="Submit test?" dismissible={false} size="sm"
        footer={<><Button variant="secondary" onClick={() => setOpen(null)}>Keep going</Button><Button onClick={() => setOpen(null)}>Submit</Button></>}>
        <p className="text-sm text-ink-muted">This one can only be closed with a button.</p>
      </Modal>
    </div>
  );
}
