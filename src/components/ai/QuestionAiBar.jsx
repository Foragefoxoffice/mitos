import { HiSparkles } from "react-icons/hi2";
import { FiRepeat } from "react-icons/fi";
import LanguageToggle from "./LanguageToggle";

// Toolbar above a question: EN|हिं toggle, Ask Mitos AI, optional "Similar question".
export default function QuestionAiBar({ language, onLanguage, translating, onAskAi, onSimilar, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {onLanguage && <LanguageToggle language={language} onChange={onLanguage} loading={translating} />}
      {onAskAi && (
        <button type="button" onClick={onAskAi}
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-primary-muted text-white text-sm font-semibold px-3.5 py-1.5 shadow-sm hover:opacity-95">
          <HiSparkles /> Ask Mitos AI
        </button>
      )}
      {onSimilar && (
        <button type="button" onClick={onSimilar}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface text-primary text-sm font-semibold px-3.5 py-1.5 hover:bg-primary-soft">
          <FiRepeat /> Similar question
        </button>
      )}
    </div>
  );
}
