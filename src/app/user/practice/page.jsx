import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom"; // ✅ React Router instead of next/navigation
import Notification from "@/components/Notification";
import {
  fetchQuestions,
  fetchQuestionsByTypes,
  checkFavoriteStatus,
  addFavoriteQuestion,
  removeFavoriteQuestion,
  getQuestionsBySubjectAndQuestionId,
  getQuestionsBySubjectAndChapterId,
  reportWrongQuestion,
  removeFromErrorBook,
  completeTopicPractice,
} from "@/utils/api";
import { useSelectedTopics } from "@/contexts/SelectedTopicsContext";
import { useSelectedQuestionTypes } from "@/contexts/SelectedQuestionTypesContext";
import PracticeNavbar from "@/components/user/practicenavbar";
import { MathJax, MathJaxContext } from "better-react-mathjax";
import { FaHeart, FaRegHeart, FaFlag } from "react-icons/fa";
import DOMPurify from "dompurify";
import ImagePopup from "@/components/ImagePopup";
import { motion } from "framer-motion";
import CommonLoader from "../../../components/commonLoader";
import ReportQuestionModal from "../../../components/ReportQuestionModal";
import { Modal, Button } from "../../../components/ui";
import { cleanOptions, favoriteIdSet, shuffle } from "@/utils/practice";
import { savePracticeResume, loadPracticeResume, clearPracticeResume } from "@/utils/practiceResume";
import { useSubscription } from "@/contexts/SubscriptionContext";
import PremiumPopup from "@/components/PremiumPopup";
import AiChatPanel from "@/components/ai/AiChatPanel";
import QuestionAiBar from "@/components/ai/QuestionAiBar";
import TermExplanationModal from "@/components/ai/TermExplanationModal";
import { useAiDictionaryTerms, termClickHandler } from "@/components/ai/useAiDictionaryTerms";
import { useQuestionTranslation } from "@/components/ai/useQuestionTranslation";
import { highlightTermsInHtml, SIMILAR_QUESTION_PROMPT } from "@/utils/ai";

const HtmlWithMath = ({ html }) => {
  const cleanHtml = DOMPurify.sanitize(html);
  return (
    <MathJax inline dynamic>
      <div dangerouslySetInnerHTML={{ __html: cleanHtml }} />
    </MathJax>
  );
};

export default function PracticePage() {
  const { selectedTopics } = useSelectedTopics();
  const { selectedQuestionTypes, selectedQuestionTypeId, chapterId, subjectId } =
    useSelectedQuestionTypes();

  const [questions, setQuestions] = useState([]);
  const [filteredQuestions, setFilteredQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userAnswers, setUserAnswers] = useState({});
  const [visitedQuestions, setVisitedQuestions] = useState({});
  const [questionLimit, setQuestionLimit] = useState(null);
  const [showQuantityPopup, setShowQuantityPopup] = useState(true);
  const [showNoQuestionsPopup, setShowNoQuestionsPopup] = useState(false);
  const [lastQuestionAttempted, setLastQuestionAttempted] = useState(false);
  const [hasCheckedQuestions, setHasCheckedQuestions] = useState(false);
  const [favoriteQuestions, setFavoriteQuestions] = useState({});
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "success",
  });
  const [imagePopup, setImagePopup] = useState({
    show: false,
    src: "",
  });
  const [reportModal, setReportModal] = useState({
    show: false,
    selectedOptions: [],
    additionalMessage: "",
    questionId: null,
  });

  const REPORT_OPTIONS = [
    "Wrong/Unclear Question",
    "Wrong/Unclear Option(s)",
    "Wrong/Blurry/No Image(s)",
    "Incorrect Answer Key",
    "Wrong/Unclear Solution",
  ];

  const navigate = useNavigate(); // ✅ React Router navigation
  // Which flow started this practice: "topics" | "types" | "subjectType" |
  // "chapter". Each entry point passes it so stale selections from an
  // earlier flow (still in the shared contexts) don't get mixed in. No
  // state (page reload) → legacy behaviour: merge every source present.
  const location = useLocation();
  const source = location.state?.source || null;
  // "errorBook": questions passed in from the Error Book (correct answers are
  // removed from it). "resume": restore the saved session (utils/practiceResume).
  const isErrorBook = source === "errorBook";
  const restoreRef = useRef(null); // pending { index } while resuming
  const [reloadKey, setReloadKey] = useState(0);
  const navButtonRefs = useRef([]);

  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const userId =
    typeof window !== "undefined" ? localStorage.getItem("userId") : null;

  useEffect(() => {
    if (navButtonRefs.current[currentQuestionIndex]) {
      navButtonRefs.current[currentQuestionIndex].scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [currentQuestionIndex]);

  useEffect(() => {
    const loadQuestions = async () => {
      try {
        setLoading(true);
        setError(null);
        setHasCheckedQuestions(false);

        let questionsByTopics = [];
        let questionsByTypes = [];
        let questionsBySubjectAndType = [];
        let questionsBySubjectAndChapter = [];

        const use = (name) => !source || source === name;

        if (source === "errorBook" || source === "resume") {
          const saved = source === "resume" ? loadPracticeResume() : null;
          const list = source === "errorBook" ? (location.state?.questions || []) : (saved?.questions || []);
          setQuestions(source === "resume" ? list : list.map((q) => ({
            id: q.id, question: q.question, options: cleanOptions(q), correctOption: q.correctOption,
            hint: q.hint, image: q.image, hintImage: q.hintImage,
          })));
          if (saved) {
            setUserAnswers(saved.userAnswers || {});
            setVisitedQuestions(saved.visited || {});
            restoreRef.current = { index: saved.index || 0 };
          }
          setQuestionLimit("full");
          setShowQuantityPopup(false);
          return;
        }

        if (use("topics") && selectedTopics.length > 0) {
          const responseTopics = await fetchQuestions(selectedTopics);
          questionsByTopics = responseTopics?.data || [];
        }

        if (use("types") && chapterId && selectedQuestionTypes.length > 0) {
          const responseTypes = await fetchQuestionsByTypes(
            selectedQuestionTypes,
            chapterId
          );
          questionsByTypes = responseTypes?.data || [];
        }

        if (use("subjectType") && subjectId && selectedQuestionTypes.length > 0) {
          const res = await getQuestionsBySubjectAndQuestionId(
            subjectId,
            selectedQuestionTypeId
          );
          questionsBySubjectAndType = res?.data || [];
        }

        if (use("chapter") && subjectId && chapterId) {
          const res = await getQuestionsBySubjectAndChapterId(
            subjectId,
            chapterId
          );
          questionsBySubjectAndChapter = res?.data || [];
        }

        const allQuestions = [
          ...questionsByTopics,
          ...questionsByTypes,
          ...questionsBySubjectAndType,
          ...questionsBySubjectAndChapter,
        ].filter(
          (question, index, self) =>
            index === self.findIndex((q) => q.id === question.id)
        );

        const formattedQuestions = allQuestions.map((question) => ({
          id: question.id,
          question: question.question,
          // [{ key: "A", text }] — blank options dropped (2/3-option questions)
          options: cleanOptions(question),
          correctOption: question.correctOption,
          hint: question.hint,
          image: question.image,
          hintImage: question.hintImage,
        }));

        // New order every session (app parity). Resume / Error Book keep theirs (handled above).
        setQuestions(shuffle(formattedQuestions));

        const favorites = {};
        formattedQuestions.forEach((q) => {
          favorites[q.id] = false;
        });
        setFavoriteQuestions(favorites);
      } catch (err) {
        console.error("Failed to fetch questions:", err);
        setError("Couldn't load questions. Check your connection and try again.");
      } finally {
        setLoading(false);
        setHasCheckedQuestions(true);
      }
    };

    loadQuestions();
  }, [selectedTopics, selectedQuestionTypes, subjectId, chapterId, source, reloadKey]);

  const checkFavorites = useCallback(async () => {
    if (questions.length > 0 && token && userId) {
      try {
        const favIds = favoriteIdSet(await checkFavoriteStatus(userId, token));
        const favoriteStatus = {};

        questions.forEach((question) => {
          favoriteStatus[question.id] = favIds.has(question.id);
        });

        setFavoriteQuestions(favoriteStatus);
      } catch (error) {
        console.error("Error checking favorite status:", error);
      }
    }
  }, [questions, token, userId]);

  useEffect(() => {
    checkFavorites();
  }, [checkFavorites]);

  const toggleFavorite = useCallback(
    async (questionId) => {
      try {
        const isCurrentlyFavorite = favoriteQuestions[questionId];
        let success = false;

        if (isCurrentlyFavorite) {
          success = await removeFavoriteQuestion(userId, questionId, token);
        } else {
          success = await addFavoriteQuestion(userId, questionId, token);
        }

        if (success) {
          setFavoriteQuestions((prev) => ({
            ...prev,
            [questionId]: !isCurrentlyFavorite,
          }));

          setNotification({
            show: true,
            message: isCurrentlyFavorite
              ? "Question removed from favorites"
              : "Question added to Favorite",
            type: "success",
          });

          setTimeout(() => {
            setNotification((prev) => ({ ...prev, show: false }));
          }, 3000);

          return true;
        } else {
          setNotification({
            show: true,
            message: "Operation failed. Please try again.",
            type: "error",
          });
          return false;
        }
      } catch (error) {
        console.error("Error updating favorite status:", error);
        setNotification({
          show: true,
          message: "An error occurred. Please try again.",
          type: "error",
        });
        return false;
      }
    },
    [token, userId, favoriteQuestions]
  );

  const handleReportQuestion = async () => {
    try {
      const { selectedOptions, additionalMessage, questionId } = reportModal;

      if (!questionId || selectedOptions.length === 0) {
        setNotification({
          show: true,
          message: "Please select at least one reason.",
          type: "error",
        });
        return;
      }

      const finalReason = `${selectedOptions.join(", ")}${additionalMessage ? ` | Details: ${additionalMessage}` : ""
        }`;

      await reportWrongQuestion(questionId, finalReason);

      setNotification({
        show: true,
        message: "Question reported successfully. Thank you!",
        type: "success",
      });

      setReportModal({
        show: false,
        selectedOptions: [],
        additionalMessage: "",
        questionId: null,
      });
    } catch (error) {
      console.error("Error reporting question:", error);
      setNotification({
        show: true,
        message: "Failed to report question. Please try again.",
        type: "error",
      });
    }
  };

  // Load failed or nothing matched: show a panel with actions instead of
  // auto-redirecting to the dashboard after 2s.
  useEffect(() => {
    if (hasCheckedQuestions && !loading) {
      setShowNoQuestionsPopup(questions.length === 0);
    }
  }, [questions, loading, hasCheckedQuestions]);

  useEffect(() => {
    if (questionLimit !== null && questions.length > 0) {
      const limit =
        questionLimit === "full"
          ? questions.length
          : Math.min(parseInt(questionLimit), questions.length);
      setFilteredQuestions(questions.slice(0, limit));
      setCurrentQuestionIndex(restoreRef.current?.index || 0);
      restoreRef.current = null;
    }
  }, [questionLimit, questions]);

  const generateQuestionLimits = (totalQuestions) => {
    if (totalQuestions === 0) return [];

    const limits = new Set();

    if (totalQuestions <= 10) {
      return ["full"];
    }

    if (totalQuestions <= 180) {
      const step = totalQuestions <= 40 ? 10 : totalQuestions <= 80 ? 20 : 30;
      for (let i = step; i < totalQuestions; i += step) {
        limits.add(i);
      }
      limits.add("full"); // Always allow full if <= 180
    } else {
      const step = 30;
      for (let i = step; i < 180; i += step) {
        limits.add(i);
      }
      limits.add(180);
      limits.add("full"); // Add full only if > 180
    }

    return Array.from(limits).sort((a, b) => {
      if (a === "full") return 1;
      if (b === "full") return -1;
      return a - b;
    });
  };

  const handleAnswer = (questionId, answerLabel) => {
    // First answer is final (the correct one is revealed immediately).
    if (userAnswers[questionId]) return;
    // Error Book practice: a correct answer clears the question from the book.
    if (isErrorBook && userId) {
      const q = filteredQuestions.find((x) => x.id === questionId);
      if (q && q.correctOption === answerLabel) removeFromErrorBook(userId, questionId).catch(() => {});
    }
    setUserAnswers((prev) => ({ ...prev, [questionId]: answerLabel }));
    setVisitedQuestions((prev) => ({ ...prev, [questionId]: true }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < filteredQuestions.length - 1) {
      setCurrentQuestionIndex((prevIndex) => prevIndex + 1);
      const nextQuestionId = filteredQuestions[currentQuestionIndex + 1].id;
      setVisitedQuestions((prev) => ({ ...prev, [nextQuestionId]: true }));
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prevIndex) => prevIndex - 1);
      const prevQuestionId = filteredQuestions[currentQuestionIndex - 1].id;
      setVisitedQuestions((prev) => ({ ...prev, [prevQuestionId]: true }));
    }
  };

  const handleSubmit = () => {
    // Topic practice finished → record topic completion (backend decides
    // whether the whole topic was covered), clear the saved session.
    const topicIds = source === "topics" || (!source && selectedTopics.length) ? selectedTopics : [];
    if (topicIds.length && filteredQuestions.length) {
      const answered = filteredQuestions.filter((q) => userAnswers[q.id]).length;
      const correct = filteredQuestions.filter((q) => userAnswers[q.id] === q.correctOption).length;
      completeTopicPractice({ topicIds, questionIds: filteredQuestions.map((q) => q.id), correct, answered }).catch(() => {});
    }
    clearPracticeResume();
    navigate(isErrorBook ? "/user/error-book" : "/user/dashboard");
  };

  // Save progress so the dashboard can offer "Continue practice".
  useEffect(() => {
    if (isErrorBook || !filteredQuestions.length || showQuantityPopup) return;
    const answeredAll = filteredQuestions.every((q) => userAnswers[q.id]);
    if (answeredAll) { clearPracticeResume(); return; }
    savePracticeResume({
      questions: filteredQuestions,
      userAnswers,
      visited: visitedQuestions,
      index: currentQuestionIndex,
      topicIds: selectedTopics,
    });
  }, [userAnswers, currentQuestionIndex, filteredQuestions, isErrorBook, showQuantityPopup]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLimitSelection = (limit) => {
    setQuestionLimit(limit);
    setShowQuantityPopup(false);
  };

  const handleQuestionNavigation = (index) => {
    setCurrentQuestionIndex(index);
    const questionId = filteredQuestions[index].id;
    setVisitedQuestions((prev) => ({ ...prev, [questionId]: true }));
  };

  const renderOptionButtons = (question) => {
    if (!question) return null;

    const answered = !!userAnswers[question.id];
    return question.options.map(({ key: currentOptionLabel, text: option }, index) => {
      const isSelected = userAnswers[question.id] === currentOptionLabel;
      const isCorrect = question.correctOption === currentOptionLabel;
      const isWrong = isSelected && !isCorrect;
      const isCorrectOption = question.correctOption === currentOptionLabel;

      let buttonClass =
        " grid grid-cols-12 gap-2 w-full text-left p-2 rounded-lg border m-0 transition-colors duration-200 ";

      if (isSelected) {
        if (isCorrect) {
          buttonClass += "bg-green-500 text-white border-green-500";
        } else {
          buttonClass += "bg-red-500 text-white border-red-500";
        }
      } else if (isCorrectOption && userAnswers[question.id]) {
        buttonClass += "bg-green-500 text-white border-green-500";
      } else {
        buttonClass += "bg-surface border border-line hover:bg-primary-soft";
      }

      {
        loading && (
          <div className="flex justify-center items-center h-screen">
            <CommonLoader />
          </div>
        )
      }


      return (
        <motion.div
          key={index}
          whileHover={{ scale: 1.02 }}
          transition={{ duration: 0.2 }}
          className="w-full"
        >
          <button
            onClick={() => handleAnswer(question.id, currentOptionLabel)}
            disabled={answered}
            className={`${buttonClass} disabled:cursor-default`}
          >
            <span className="font-bold option_label flex items-center justify-center col-span-2 sm:col-span-1 md:col-span-2 lg:col-span-1">
              {currentOptionLabel}
            </span>
            <div className="col-span-10 md:col-span-10 lg:col-span-11">
              <HtmlWithMath html={translation && question.id === cq?.id ? (translation[`option${currentOptionLabel}`] || option) : option} />
            </div>
          </button>
        </motion.div>
      );
    });
  };
  const questionLimits = generateQuestionLimits(questions.length);

  /* ---------------- AI: Hindi, keywords, Ask Mitos AI ---------------- */
  const cq = filteredQuestions[currentQuestionIndex] || null;
  const cqAnswered = !!(cq && userAnswers[cq.id]);
  const { language, setLanguage, translation, loading: translating } = useQuestionTranslation(
    cq?.id, "mock", filteredQuestions.map((q) => q.id)
  );
  const { terms, selectedTerm, explanation, loadingExplanation, openTerm, closeTerm } = useAiDictionaryTerms(cq?.id, "mock", language);
  const { isPremium } = useSubscription() || {};
  const [aiChat, setAiChat] = useState(null); // { initialPrompt } when open
  const [aiPremiumPopup, setAiPremiumPopup] = useState(false);
  const onTermClick = termClickHandler({ isPremium, openTerm, onPremiumBlocked: () => setAiPremiumPopup(true) });
  const tr = (text, field) => (translation && translation[field] ? translation[field] : text);
  // Keywords only after answering (no spoilers) in the question; always in the solution.
  const questionHtml = cq ? (cqAnswered ? highlightTermsInHtml(tr(cq.question, "question"), terms) : tr(cq.question, "question")) : "";
  const hintHtml = cq ? highlightTermsInHtml(tr(cq.hint, "hint"), terms) : "";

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
      <div className="px-4 sm:px-10 md:px-10 lg:px-40 pt-6">

        {loading ? (
          <CommonLoader />
        ) : (
          <>
            <Modal
              open={showNoQuestionsPopup && questions.length === 0}
              dismissible={false}
              size="sm"
              title={error ? "Couldn't load questions" : "No questions available"}
              footer={
                <>
                  <Button variant="secondary" onClick={() => navigate("/user/dashboard")}>
                    Back to dashboard
                  </Button>
                  {error && <Button onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>}
                </>
              }
            >
              <p className="text-sm text-ink-muted">
                {error || "There are no questions for this selection yet. Try another topic or question type."}
              </p>
            </Modal>

            {/* Must pick a size (or go Back) before practising — not dismissible */}
            <Modal
              open={showQuantityPopup && questions.length > 0 && !showNoQuestionsPopup}
              dismissible={false}
              size="sm"
              title="Select number of questions"
              footer={
                <>
                  <Button variant="secondary" onClick={() => navigate(-1)}>Back</Button>
                  <Button
                    disabled={questionLimit === null}
                    onClick={() => {
                      if (questionLimit !== null) setShowQuantityPopup(false);
                    }}
                  >
                    Start Practice
                  </Button>
                </>
              }
            >
              <div className="space-y-3">
                {questionLimits.map((limit, index) => {
                  const isSelected = questionLimit === limit;
                  return (
                    <label
                      key={index}
                      className={`flex items-center p-3.5 rounded-xl border-2 transition-colors cursor-pointer ${
                        isSelected ? "bg-primary-soft border-primary" : "bg-surface border-line hover:bg-page"
                      }`}
                      onClick={() => setQuestionLimit(limit)}
                    >
                      <input
                        type="radio"
                        name="questionLimit"
                        checked={isSelected}
                        readOnly
                        className="w-5 h-5 accent-primary pointer-events-none"
                      />
                      <span className={`ml-3 font-medium ${isSelected ? "text-primary" : "text-ink"}`}>
                        {limit === "full"
                          ? `Practice Full Questions (${questions.length})`
                          : `${limit} Questions`}
                      </span>
                    </label>
                  );
                })}
              </div>
            </Modal>

            <ReportQuestionModal
              reportModal={reportModal}
              setReportModal={setReportModal}
              options={REPORT_OPTIONS}
              onSubmit={handleReportQuestion}
            />

            <div className="test_nav">
              <PracticeNavbar />
            </div>

            {filteredQuestions.length > 0 && (
              <div className="test_containerss">
                <div className="question-navigation mb-4 navborders overflow-x-auto m-auto w-full scroll-smooth">
                  <div className="flex gap-2 m-3 p-2 rounded-lg min-w-max">
                    {filteredQuestions.map((question, index) => {
                      const isCurrent = currentQuestionIndex === index;
                      const isVisited = visitedQuestions[question.id];
                      const isAnswered = userAnswers[question.id];
                      const isCorrect =
                        isAnswered &&
                        userAnswers[question.id] === question.correctOption;

                      let buttonClass =
                        "min-w-[40px] h-10 rounded-full flex items-center justify-center transition duration-300 shadow-sm hover:scale-105";

                      // Same status colours as the test palette.
                      if (isCurrent) {
                        buttonClass += " bg-primary text-white ring-2 ring-primary/30";
                      } else if (isAnswered) {
                        buttonClass += isCorrect
                          ? " bg-green-600 text-white"
                          : " bg-red-600 text-white";
                      } else if (isVisited) {
                        buttonClass += " bg-amber-600 text-white";
                      } else {
                        buttonClass += " bg-primary-soft text-primary";
                      }

                      return (
                        <button
                          key={index}
                          ref={(el) => (navButtonRefs.current[index] = el)}
                          onClick={() => handleQuestionNavigation(index)}
                          className={buttonClass}
                          aria-label={`Question ${index + 1}`}
                        >
                          {index + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="test_container1 m-auto">
                  <div className="flex justify-between items-center">
                    <h2 className="">
                      Question {currentQuestionIndex + 1} /{" "}
                      {filteredQuestions.length}
                    </h2>
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          setReportModal({
                            show: true,
                            selectedOptions: [],
                            additionalMessage: "",
                            questionId: filteredQuestions[currentQuestionIndex].id,
                          })
                        }
                        className="p-2 text-sm bg-red-100 text-red-600 rounded hover:bg-red-200 flex items-center gap-1"
                        title="Report this question"
                      >
                        <FaFlag className="w-4 h-4" />
                        <span className="hidden sm:inline">Report</span>
                      </button>

                      <button
                        onClick={() =>
                          toggleFavorite(filteredQuestions[currentQuestionIndex].id)
                        }
                        className="p-2 rounded-full bg-transparent transition duration-200"
                        aria-label={
                          favoriteQuestions[
                            filteredQuestions[currentQuestionIndex].id
                          ]
                            ? "Remove from favorites"
                            : "Add to favorites"
                        }
                      >
                        {favoriteQuestions[
                          filteredQuestions[currentQuestionIndex].id
                        ] ? (
                          <FaHeart className="text-red-500 w-6 h-6" />
                        ) : (
                          <FaRegHeart className="text-black w-6 h-6" />
                        )}
                      </button>
                    </div>
                  </div>

                  <QuestionAiBar
                    className="mt-3 mb-2"
                    language={language}
                    onLanguage={setLanguage}
                    translating={translating}
                    onAskAi={() => setAiChat({ initialPrompt: null })}
                    onSimilar={cqAnswered ? () => setAiChat({ initialPrompt: SIMILAR_QUESTION_PROMPT }) : null}
                  />

                  <div className="question-content" onClick={onTermClick}>
                    <HtmlWithMath html={questionHtml} />
                  </div>

                  {filteredQuestions[currentQuestionIndex].image && (
                    <img
                      src={`https://mitoslearning.in/${filteredQuestions[currentQuestionIndex].image}`}
                      alt="Question illustration"
                      referrerPolicy="no-referrer"
                      className="max-w-full h-auto my-4 cursor-zoom-in"
                      onClick={() =>
                        setImagePopup({
                          show: true,
                          src: `https://mitoslearning.in/${filteredQuestions[currentQuestionIndex].image}`,
                        })
                      }
                    />
                  )}

                  <div className="option_btns grid md:grid-cols-2 gap-4">
                    {renderOptionButtons(filteredQuestions[currentQuestionIndex])}
                  </div>

                  {userAnswers[filteredQuestions[currentQuestionIndex].id] && (
                    <div
                      className={`mt-4 p-6 rounded-lg border ${userAnswers[filteredQuestions[currentQuestionIndex].id] ===
                        filteredQuestions[currentQuestionIndex].correctOption
                        ? "bg-green-100 border-green-300"
                        : "bg-red-100 border-red-300"
                        }`}
                    >
                      <p
                        className="text-green-800 font-bold"
                        style={{ fontWeight: 800 }}
                      >
                        Correct Answer:{" "}
                        {filteredQuestions[currentQuestionIndex].correctOption}
                      </p>

                      {filteredQuestions[currentQuestionIndex].hint && (
                        <div className="mt-2">
                          <p className="text-red-500 font-bold">Solution:</p>
                          {filteredQuestions[currentQuestionIndex].hintImage && (
                            <img
                              src={`https://mitoslearning.in/${filteredQuestions[currentQuestionIndex].hintImage}`}
                              alt="Hint illustration"
                              referrerPolicy="no-referrer"
                              className="max-w-full h-auto my-2 cursor-zoom-in"
                              onClick={() =>
                                setImagePopup({
                                  show: true,
                                  src: `https://mitoslearning.in/${filteredQuestions[currentQuestionIndex].hintImage}`,
                                })
                              }
                            />
                          )}
                          <div onClick={onTermClick}>
                            <HtmlWithMath html={hintHtml} />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="nav_btns flex justify-between mt-6">
                    <button
                      onClick={handlePrevious}
                      className="px-4 py-2 bg-surface border border-line text-primary font-semibold rounded-xl hover:bg-primary-soft disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      disabled={currentQuestionIndex === 0}
                    >
                      Previous
                    </button>
                    {currentQuestionIndex === filteredQuestions.length - 1 ? (
                      <button
                        onClick={handleSubmit}
                        className="md:px-4 py-2 bg-primary text-white font-semibold rounded-xl hover:bg-primary-hover cursor-pointer"
                      >
                        More practice
                      </button>
                    ) : (
                      <button
                        onClick={handleNext}
                        className="px-4 py-2 bg-primary text-white font-semibold rounded-xl hover:bg-primary-hover cursor-pointer"
                      >
                        Next
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <Modal open={lastQuestionAttempted} dismissible={false} size="sm" title="Try another set of questions"
              footer={<Button onClick={handleSubmit}>Click Here</Button>}>
              <p className="text-sm text-ink-muted">You&apos;ve reached the end of this set.</p>
            </Modal>

            <AiChatPanel
              open={!!aiChat}
              onClose={() => setAiChat(null)}
              question={cq}
              hasAnswered={cqAnswered}
              sourceType="mock"
              initialPrompt={aiChat?.initialPrompt || null}
            />
            <TermExplanationModal open={!!selectedTerm} term={selectedTerm} explanation={explanation}
              loading={loadingExplanation} onClose={closeTerm} />
            {aiPremiumPopup && <PremiumPopup onClose={() => setAiPremiumPopup(false)} />}

            {notification.show && (
              <Notification
                message={notification.message}
                type={notification.type}
                onClose={() =>
                  setNotification((prev) => ({ ...prev, show: false }))
                }
              />
            )}
            {imagePopup.show && (
              <ImagePopup
                src={imagePopup.src}
                onClose={() => setImagePopup({ show: false, src: "" })}
              />
            )}

          </>
        )}

      </div>
    </MathJaxContext>
  );
}
