"use client";
import React, { useCallback, useState } from "react";
import DOMPurify from "dompurify";
import { FaHeart, FaRegHeart, FaFlag } from "react-icons/fa";
import { FiCheck, FiX } from "react-icons/fi";
import { MathJax, MathJaxContext } from "better-react-mathjax";
import ImagePopup from "@/components/ImagePopup";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "@/contexts/SubscriptionContext";
import PremiumPopup from "@/components/PremiumPopup";
import AiChatPanel from "@/components/ai/AiChatPanel";
import QuestionAiBar from "@/components/ai/QuestionAiBar";
import TermExplanationModal from "@/components/ai/TermExplanationModal";
import { useAiDictionaryTerms, termClickHandler } from "@/components/ai/useAiDictionaryTerms";
import { useQuestionTranslation } from "@/components/ai/useQuestionTranslation";
import { highlightTermsInHtml, SIMILAR_QUESTION_PROMPT } from "@/utils/ai";

// Helper component to render HTML with MathJax support
const HtmlWithMath = ({ html }) => {
  // Sanitize the HTML first
  const cleanHtml = DOMPurify.sanitize(html);

  return (
    <MathJax inline dynamic>
      <div dangerouslySetInnerHTML={{ __html: cleanHtml }} />
    </MathJax>
  );
};

export const TestQuestion = ({
  question,
  userAnswers,
  handleAnswer,
  currentQuestionIndex,
  filteredQuestions,
  toggleFavorite,
  isFavorite,
  onShowAnswers,
  onReportQuestion,
  // AI (answers review only — never during a live test): { sourceType: "mock" | "test-series" }
  ai = null,
}) => {
  // Language switch: live test AND review (same as the app). AI chat + term
  // highlights: answers review only (would leak answers during a live test).
  const langOn = !!ai;
  const aiOn = langOn && onShowAnswers === true;
  const aiSource = ai?.sourceType || "mock";
  const { language, setLanguage, translation, loading: translating } = useQuestionTranslation(
    langOn ? question?.id : null, aiSource, langOn ? (filteredQuestions || []).map((q) => q.id) : null
  );
  const { terms, selectedTerm, explanation, loadingExplanation, openTerm, closeTerm } = useAiDictionaryTerms(
    aiOn ? question?.id : null, aiSource, language
  );
  const { isPremium } = useSubscription() || {};
  const [aiChat, setAiChat] = useState(null); // { initialPrompt } while the chat panel is open
  const [aiPremiumPopup, setAiPremiumPopup] = useState(false);
  const onTermClick = termClickHandler({ isPremium, openTerm, onPremiumBlocked: () => setAiPremiumPopup(true) });
  const tr = (text, field) => (langOn && translation && translation[field] ? translation[field] : text);
  const [imagePopup, setImagePopup] = useState({
    show: false,
    src: "",
  });
  const navigate = useNavigate();

  const renderOptionButtons = useCallback(
    (question) => {
      return question.options.map((option, index) => {
        const optionLabels = ["A", "B", "C", "D"];
        const currentOptionLabel = optionLabels[index];

        // Skip blank options (2/3-option questions) — labels stay positional.
        const text = String(option ?? "");
        if (!/<img\b/i.test(text) && !text.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim()) {
          return null;
        }

        const userSelected = userAnswers[question.id];
        const isSelected = userSelected === currentOptionLabel;
        const isCorrect = question.correctOption === currentOptionLabel;

        let buttonClass =
          "flex items-center gap-3 w-full text-left px-4 py-3 rounded-xl border-2 transition-colors duration-150 ";
        let labelClass = "border-line bg-surface text-primary";
        let tag = null;

        if (onShowAnswers) {
          if (isCorrect) {
            buttonClass += "bg-green-50 border-green-500 text-ink";
            labelClass = "border-green-600 bg-green-600 text-white";
            tag = <span className="shrink-0 inline-flex items-center gap-1 text-xs! font-bold text-green-700"><FiCheck /> {isSelected ? "Your answer · Correct" : "Correct answer"}</span>;
          } else if (isSelected) {
            buttonClass += "bg-red-50 border-red-500 text-ink";
            labelClass = "border-red-600 bg-red-600 text-white";
            tag = <span className="shrink-0 inline-flex items-center gap-1 text-xs! font-bold text-red-700"><FiX /> Your answer</span>;
          } else {
            buttonClass += "bg-surface border-line text-ink";
          }
        } else if (isSelected) {
          buttonClass += "bg-primary text-white border-primary selected";
          labelClass = "border-white bg-white text-primary";
        } else {
          buttonClass += "bg-surface border-line text-ink hover:border-primary/40 hover:bg-primary-soft/40";
        }

        return (
          <motion.div
            key={index}
            whileHover={{ scale: !onShowAnswers ? 1.01 : 1 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            <button
              onClick={() =>
                !onShowAnswers && handleAnswer(question.id, currentOptionLabel)
              }
              className={buttonClass}
              disabled={onShowAnswers}
            >
              <span className={`shrink-0 w-8 h-8 rounded-full border flex items-center justify-center font-bold text-sm! ${labelClass}`}>
                {currentOptionLabel}
              </span>
              <div className="flex-1 min-w-0 question_option">
                <HtmlWithMath html={tr(option, `option${currentOptionLabel}`)} />
              </div>
              {tag}
            </button>
          </motion.div>
        );
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [handleAnswer, userAnswers, onShowAnswers, translation, langOn]
  );

  return (
    <MathJaxContext
      config={{
        loader: { load: ["input/tex", "output/chtml"] },
        tex: {
          packages: { "[+]": ["color", "mhchem"] },
          inlineMath: [
            ["$", "$"],
            ["\\(", "\\)"],
          ],
          displayMath: [
            ["$$", "$$"],
            ["\\[", "\\]"],
          ],
        },
      }}
    >
      <div className="flex flex-wrap items-center gap-3 pt-2 pb-4">
        <h2 className="text-base font-bold text-ink">
          Question {currentQuestionIndex + 1}
          <span className="text-ink-muted font-medium"> / {filteredQuestions.length}</span>
        </h2>
        {onShowAnswers === true && (() => {
          const ans = userAnswers[question.id];
          const [cls, label] = !ans
            ? ["bg-amber-100 text-amber-800", "Not answered"]
            : ans === question.correctOption
              ? ["bg-green-100 text-green-800", "Correct · +4"]
              : ["bg-red-100 text-red-800", "Wrong · −1"];
          return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${cls}`}>{label}</span>;
        })()}
        <div className="ml-auto flex items-center gap-1">
          {toggleFavorite && (
            <button
              type="button"
              onClick={() => toggleFavorite(question.id)}
              aria-label={isFavorite ? "Remove from favourites" : "Add to favourites"}
              title={isFavorite ? "Remove from favourites" : "Add to favourites"}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-primary-soft"
            >
              {isFavorite ? <FaHeart className="text-red-500 w-5 h-5" /> : <FaRegHeart className="text-ink-muted w-5 h-5" />}
            </button>
          )}
          {onReportQuestion && (
            <button
              type="button"
              onClick={onReportQuestion}
              title="Report this question"
              className="h-9 px-3 rounded-full text-sm font-medium text-ink-muted hover:bg-red-50 hover:text-red-600 flex items-center gap-1.5"
            >
              <FaFlag className="w-3.5 h-3.5" /> Report
            </button>
          )}
        </div>
      </div>

      {langOn && (
        <QuestionAiBar className="mb-3" language={language} onLanguage={setLanguage} translating={translating}
          onAskAi={aiOn ? () => setAiChat({ initialPrompt: null }) : undefined}
          onSimilar={aiOn ? () => setAiChat({ initialPrompt: SIMILAR_QUESTION_PROMPT }) : undefined} />
      )}
      <div className="mb-4 question_option qution_text" onClick={aiOn ? onTermClick : undefined}>
        <HtmlWithMath html={aiOn ? highlightTermsInHtml(tr(question.question, "question"), terms) : tr(question.question, "question")} />
      </div>
      {question.image && (
        <img
          alt=""
          src={`https://mitoslearning.in/${question.image}`}
          className="max-w-full h-auto my-4 rounded"
          onClick={() =>
            setImagePopup({
              show: true,
              src: `https://mitoslearning.in/${question.image}`,
            })
          }
        />
      )}
      <div className="option_btns flex flex-col gap-3">
        {renderOptionButtons(question)}
      </div>
      {onShowAnswers === true && (
        <div className="mt-5 mb-4 rounded-xl border border-line bg-surface overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-line bg-green-50">
            <span className="text-sm font-semibold text-ink-muted">Correct answer</span>
            <span className="w-7 h-7 rounded-full bg-green-600 text-white font-bold text-sm flex items-center justify-center">
              {question.correctOption}
            </span>
            {userAnswers[question.id] && userAnswers[question.id] !== question.correctOption && (
              <span className="text-sm text-ink-muted">
                You chose <b className="text-red-600">{userAnswers[question.id]}</b>
              </span>
            )}
          </div>
          <div className="px-4 py-4 question_option">
            <p className="text-xs font-bold uppercase tracking-wider text-primary mb-2">Solution</p>
            <div onClick={aiOn ? onTermClick : undefined} className="text-ink leading-relaxed">
              <HtmlWithMath html={aiOn ? highlightTermsInHtml(tr(question.hint, "hint"), terms) : question.hint} />
            </div>
            {question.hintImage && (
              <img
                src={`https://mitoslearning.in/${question.hintImage}`}
                alt="Solution illustration"
                className="max-w-full h-auto mt-3 rounded-lg cursor-zoom-in"
                onClick={() =>
                  setImagePopup({
                    show: true,
                    src: `https://mitoslearning.in/${question.hintImage}`,
                  })
                }
              />
            )}
          </div>
        </div>
      )}
      {aiOn && (
        <>
          <AiChatPanel open={!!aiChat} onClose={() => setAiChat(null)} question={question} hasAnswered sourceType={aiSource}
            initialPrompt={aiChat?.initialPrompt || null} />
          <TermExplanationModal open={!!selectedTerm} term={selectedTerm} explanation={explanation}
            loading={loadingExplanation} onClose={closeTerm} />
          {aiPremiumPopup && <PremiumPopup onClose={() => setAiPremiumPopup(false)} />}
        </>
      )}
      {imagePopup.show && (
        <ImagePopup
          src={imagePopup.src}
          onClose={() => setImagePopup({ show: false, src: "" })}
        />
      )}
    </MathJaxContext>
  );
};
