import { useEffect, useState } from "react";
import { Modal, StateView } from "../ui";
import MathHtml from "./MathHtml";

const LABELS = {
  en: { simpleExplanation: "Simple", eli5: "ELI5", detailedExplanation: "Detailed", eli5Note: "ELI5 = Explain Like I'm 5", mnemonic: "Mnemonic", realLifeExample: "Real-life example", notFound: "Explanation not available." },
  hi: { simpleExplanation: "सरल", eli5: "आसान भाषा", detailedExplanation: "विस्तार से", eli5Note: "बिल्कुल आसान शब्दों में", mnemonic: "याद रखने की ट्रिक", realLifeExample: "दैनिक जीवन में उदाहरण", notFound: "व्याख्या उपलब्ध नहीं है।" },
};
const LEVELS = ["simpleExplanation", "eli5", "detailedExplanation"];

// AI dictionary entry: three explanation levels + meaning, mnemonic, example.
export default function TermExplanationModal({ open, term, explanation, loading, onClose }) {
  const [level, setLevel] = useState("simpleExplanation");
  useEffect(() => { if (open) setLevel("simpleExplanation"); }, [open, term]);
  const L = LABELS[explanation?.language] || LABELS.en;

  return (
    <Modal open={open} onClose={onClose} title={term || "Keyword"} size="md">
      {loading ? (
        <StateView kind="loading" />
      ) : !explanation ? (
        <p className="text-sm text-ink-muted">{L.notFound}</p>
      ) : (
        <div className="space-y-4">
          {explanation.meaning && <p className="italic font-bold text-primary">{explanation.meaning}</p>}
          <div className="flex gap-2" role="tablist">
            {LEVELS.map((k) => (
              <button key={k} type="button" role="tab" aria-selected={level === k} onClick={() => setLevel(k)}
                className={`px-3 py-1 rounded-full text-xs font-bold ${level === k ? "bg-primary text-white" : "bg-primary-soft text-primary"}`}>
                {L[k]}
              </button>
            ))}
          </div>
          {level === "eli5" && <p className="text-xs italic text-ink-muted">{L.eli5Note}</p>}
          <MathHtml html={explanation[level] || L.notFound} className="text-sm text-ink leading-relaxed" />
          {explanation.mnemonic && (
            <div className="rounded-xl bg-amber-100 p-3">
              <p className="text-xs font-bold text-amber-800 mb-1">{L.mnemonic}</p>
              <MathHtml html={explanation.mnemonic} className="text-sm text-ink" />
            </div>
          )}
          {explanation.realLifeExample && (
            <div className="rounded-xl bg-green-100 p-3">
              <p className="text-xs font-bold text-green-700 mb-1">{L.realLifeExample}</p>
              <MathHtml html={explanation.realLifeExample} className="text-sm text-ink" />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
