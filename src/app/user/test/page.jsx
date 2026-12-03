import React, {
  useState,
  useEffect,
  useContext,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchFullTestQuestion,
  fetchFullTestByPortion,
  fetchCustomTestQuestions,
  checkFavoriteStatus,
  addFavoriteQuestion,
  removeFavoriteQuestion,
  reportWrongQuestion,
  saveTestResult as postTestResult,
} from "@/utils/api";
import { favoriteIdSet } from "@/utils/practice";
import { timerStartValue } from "@/utils/testTimer";
import { TestContext } from "@/contexts/TestContext";
import { TestHeader } from "@/components/fulltest/TestHeader";
import { TestQuestion } from "@/components/fulltest/TestQuestion";
import { TestNavigation } from "@/components/fulltest/TestNavigation";
import { TestResults } from "@/components/fulltest/TestResults";
import { TestInstructions } from "@/components/fulltest/TestInstructions";
import { TestSidebar } from "@/components/fulltest/TestSidebar";
import { TestTimer } from "@/components/fulltest/TestTimer";
import Notification from "@/components/Notification";
import CommonLoader from "../../../components/commonLoader";
import ReportQuestionModal from "../../../components/ReportQuestionModal";
import { Modal, Button, BackButton } from "../../../components/ui";

// ⚡ Only changed router-related parts
export default function TestPage() {
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userAnswers, setUserAnswers] = useState({});
  const [visitedQuestions, setVisitedQuestions] = useState({});
  const [markedQuestions, setMarkedQuestions] = useState({});
  const [showInstructionPopup, setShowInstructionPopup] = useState(true);
  const [showResults, setShowResults] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [subjectFilter, setSubjectFilter] = useState(null);

  const navigate = useNavigate();
  const { testData, savedTestData, setSavedTestData } = useContext(TestContext);
  const portionId = testData?.portionId;
  const chapterIds = testData?.chapterIds;
  const questionLimit = testData?.questionLimit;
  const [isViewOnlyMode, setIsViewOnlyMode] = useState(false);
  const [currentTestName, setCurrentTestName] = useState(null);

  const [token, setToken] = useState(null);
  const questionNavRefs = useRef([]);
  const hasLoadedRef = useRef(false);
  // Submit state: answers stay on screen if saving fails (Retry bar).
  const submittingRef = useRef(false);
  // Time ran out → the clock never restarts (even if the auto-submit fails),
  // and timeTaken is frozen at the first submit attempt.
  const timeUpRef = useRef(false);
  const frozenTimeTakenRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const leavingRef = useRef(false);
  const [submitError, setSubmitError] = useState(null);
  // Load failure: "Try again" re-runs the question load.
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [userId, setUserId] = useState(null);

  const [showSubmitConfirmation, setShowSubmitConfirmation] = useState(false);
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    type: "success",
  });
  const [favoriteQuestions, setFavoriteQuestions] = useState({});
  const [showAnswer, setShowAnswer] = useState(false);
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

  useEffect(() => {
    if (typeof window !== "undefined") {
      setToken(localStorage.getItem("token"));
      setUserId(localStorage.getItem("userId"));
    }
  }, []);

  const totalTime = useMemo(() => questions.length * 60, [questions.length]);

  const getUniqueSubjects = useMemo(() => {
    if (!questions || !Array.isArray(questions)) return [];

    const subjectsMap = new Map();

    questions.forEach((question) => {
      if (question?.subjectId) {
        const fullSubjectName =
          typeof question.subject === "string"
            ? question.subject
            : `Subject ${question.subjectId}`;

        const baseSubjectName = fullSubjectName.replace(
          /^\d+(th|rd|nd|st)\s/,
          ""
        );

        if (!subjectsMap.has(baseSubjectName)) {
          subjectsMap.set(baseSubjectName, {
            id: baseSubjectName,
            name: baseSubjectName,
            originalIds: new Set(),
          });
        }

        subjectsMap.get(baseSubjectName).originalIds.add(question.subjectId);
      }
    });

    return Array.from(subjectsMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    if (!Array.isArray(questions)) return [];
    if (!subjectFilter) return questions;

    const subjectGroup = getUniqueSubjects.find(
      (subj) => subj.id === subjectFilter
    );

    if (!subjectGroup) return questions;

    return questions.filter((question) =>
      subjectGroup.originalIds.has(question?.subjectId)
    );
  }, [questions, subjectFilter, getUniqueSubjects]);

  useEffect(() => {
    if (filteredQuestions.length > 0) {
      setCurrentQuestionIndex(0);
      const firstQuestion = filteredQuestions[0];
      if (firstQuestion?.id) {
        setVisitedQuestions((prev) => ({
          ...prev,
          [firstQuestion.id]: true,
        }));
      }
    }
  }, [filteredQuestions]);

  const formatTime = useCallback((seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? "0" : ""}${remainingSeconds}`;
  }, []);

  const scrollToCurrentQuestion = useCallback(() => {
    if (questionNavRefs.current[currentQuestionIndex]) {
      questionNavRefs.current[currentQuestionIndex].scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [currentQuestionIndex]);

  useEffect(() => {
    scrollToCurrentQuestion();
  }, [currentQuestionIndex, scrollToCurrentQuestion]);

  const handleAnswer = useCallback((questionId, answer) => {
    setUserAnswers((prev) => ({ ...prev, [questionId]: answer }));
    setVisitedQuestions((prev) => ({ ...prev, [questionId]: true }));
  }, []);

  const toggleMarkAsReview = useCallback((questionId) => {
    setMarkedQuestions((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
    setVisitedQuestions((prev) => ({
      ...prev,
      [questionId]: true,
    }));
  }, []);

  const handleNext = useCallback(() => {
    if (!Array.isArray(filteredQuestions)) return;

    // 1. If not at last question, move to next question
    if (currentQuestionIndex < filteredQuestions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      setVisitedQuestions((prev) => ({
        ...prev,
        [filteredQuestions[nextIndex].id]: true,
      }));
      return;
    }

    // 2. If at last question with subject filter
    if (subjectFilter) {
      const subjectOrder = ["Physics", "Chemistry", "Biology"];
      const sortedSubjects = [...getUniqueSubjects].sort(
        (a, b) => subjectOrder.indexOf(a.name) - subjectOrder.indexOf(b.name)
      );

      const currentSubjectIndex = sortedSubjects.findIndex(
        (subj) => subj.id === subjectFilter
      );

      // 2a. Move to next subject in predefined order
      if (currentSubjectIndex < sortedSubjects.length - 1) {
        const nextSubject = sortedSubjects[currentSubjectIndex + 1];
        const nextSubjectQuestions = questions.filter((q) =>
          nextSubject.originalIds.has(q.subjectId)
        );

        if (nextSubjectQuestions.length > 0) {
          setSubjectFilter(nextSubject.id);
          const firstQuestionIndex = questions.findIndex(
            (q) => q.id === nextSubjectQuestions[0].id
          );
          setCurrentQuestionIndex(firstQuestionIndex);
          setVisitedQuestions((prev) => ({
            ...prev,
            [nextSubjectQuestions[0].id]: true,
          }));
          return;
        }
      }

      // 2b. If no more subjects, return to all subjects view
      setSubjectFilter(null);
      setCurrentQuestionIndex(0);
      if (questions[0]?.id) {
        setVisitedQuestions((prev) => ({ ...prev, [questions[0].id]: true }));
      }
    }
  }, [
    currentQuestionIndex,
    filteredQuestions,
    getUniqueSubjects,
    questions,
    subjectFilter,
  ]);

  const handlePrevious = useCallback(() => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
      const prevQuestion = filteredQuestions[currentQuestionIndex - 1];
      if (prevQuestion?.id) {
        setVisitedQuestions((prev) => ({ ...prev, [prevQuestion.id]: true }));
      }
    }
  }, [currentQuestionIndex, filteredQuestions]);

  const handleQuestionNavigation = useCallback(
    (index) => {
      if (
        Array.isArray(filteredQuestions) &&
        index >= 0 &&
        index < filteredQuestions.length
      ) {
        setCurrentQuestionIndex(index);
        const question = filteredQuestions[index];
        if (question?.id) {
          setVisitedQuestions((prev) => ({ ...prev, [question.id]: true }));
        }
      }
    },
    [filteredQuestions]
  );

  const calculateScore = useCallback(() => {
    let score = 0;

    if (!Array.isArray(questions)) return score;

    questions.forEach((question) => {
      const userAnswer = userAnswers[question.id];

      if (
        userAnswer !== undefined &&
        userAnswer !== null &&
        userAnswer !== ""
      ) {
        if (userAnswer === question.correctOption) {
          score += 4;
        } else {
          score -= 1;
        }
      }
    });

    return score;
  }, [questions, userAnswers]);

  const calculateCorrectAnswers = useCallback(() => {
    let correctCount = 0;
    if (!Array.isArray(questions)) return correctCount;

    questions.forEach((question) => {
      if (userAnswers[question.id] === question.correctOption) {
        correctCount++;
      }
    });
    return correctCount;
  }, [questions, userAnswers]);

  const calculateWrongAnswers = useCallback(() => {
    let wrongCount = 0;
    if (!Array.isArray(questions)) return wrongCount;

    questions.forEach((question) => {
      if (
        userAnswers[question.id] &&
        userAnswers[question.id] !== question.correctOption
      ) {
        wrongCount++;
      }
    });
    return wrongCount;
  }, [questions, userAnswers]);

  const calculateAccuracy = useCallback(() => {
    if (!Array.isArray(questions)) return 0;

    const correctAnswers = questions.filter(
      (question) => userAnswers[question.id] === question.correctOption
    ).length;
    const totalAnswered = Object.keys(userAnswers).length;
    return totalAnswered === 0
      ? 0
      : Math.round((correctAnswers / totalAnswered) * 100);
  }, [questions, userAnswers]);

  const calculateResultsByType = useCallback(() => {
    const resultsByType = {};
    if (!Array.isArray(questions)) return resultsByType;

    questions.forEach((question) => {
      if (!question) return;

      const typeName =
        question.type === "Unknown Type" ? "Uncategorized" : question.type;
      const typeId =
        question.typeId === "unknown" ? "uncategorized" : question.typeId;
      const subject = question.subject;
      const subjectId = question.subjectId;

      if (userAnswers[question.id] !== undefined) {
        if (!resultsByType[typeId]) {
          resultsByType[typeId] = {
            typeName,
            typeId,
            attempted: 0,
            correct: 0,
            wrong: 0,
            subjects: {},
          };
        }

        if (!resultsByType[typeId].subjects[subject]) {
          resultsByType[typeId].subjects[subject] = {
            subjectId,
            attempted: 0,
            correct: 0,
            wrong: 0,
          };
        }

        resultsByType[typeId].attempted += 1;
        resultsByType[typeId].subjects[subject].attempted += 1;

        if (userAnswers[question.id] === question.correctOption) {
          resultsByType[typeId].correct += 1;
          resultsByType[typeId].subjects[subject].correct += 1;
        } else {
          resultsByType[typeId].wrong += 1;
          resultsByType[typeId].subjects[subject].wrong += 1;
        }
      }
    });

    return resultsByType;
  }, [questions, userAnswers]);

  const calculateResultsByChapter = useCallback(() => {
    const resultsByChapter = {};
    if (!Array.isArray(questions)) return resultsByChapter;

    questions.forEach((question) => {
      if (!question) return;

      const chapterId = question.chapterId;
      const chapterName = question.chapter;
      const subject = question.subject;
      const subjectId = question.subjectId;

      if (userAnswers[question.id] !== undefined) {
        if (!resultsByChapter[chapterId]) {
          resultsByChapter[chapterId] = {
            chapterName,
            attempted: 0,
            correct: 0,
            wrong: 0,
            subjectId,
            subject,
          };
        }

        resultsByChapter[chapterId].attempted += 1;

        if (userAnswers[question.id] === question.correctOption) {
          resultsByChapter[chapterId].correct += 1;
        } else {
          resultsByChapter[chapterId].wrong += 1;
        }
      }
    });

    return resultsByChapter;
  }, [questions, userAnswers]);

  const calculateResultsBySubject = useCallback(() => {
    const resultsBySubject = {};
    if (!Array.isArray(questions)) return resultsBySubject;

    questions.forEach((question) => {
      if (!question) return;

      const subjectId = question.subjectId;
      const subjectName = question.subject;

      if (!resultsBySubject[subjectId]) {
        resultsBySubject[subjectId] = {
          subjectName,
          attempted: 0,
          correct: 0,
          wrong: 0,
          unanswered: 0,
          accuracy: 0,
          total: 0,
        };
      }

      resultsBySubject[subjectId].total += 1;

      if (userAnswers[question.id] !== undefined) {
        resultsBySubject[subjectId].attempted += 1;

        if (userAnswers[question.id] === question.correctOption) {
          resultsBySubject[subjectId].correct += 1;
        } else {
          resultsBySubject[subjectId].wrong += 1;
        }
      } else {
        resultsBySubject[subjectId].unanswered += 1;
      }
    });

    Object.keys(resultsBySubject).forEach((subjectId) => {
      const subject = resultsBySubject[subjectId];
      subject.accuracy =
        subject.attempted === 0
          ? 0
          : Math.round((subject.correct / subject.attempted) * 100);
    });

    return resultsBySubject;
  }, [questions, userAnswers]);

  const saveTestResult = useCallback(async (resultData) => postTestResult(resultData), []);

  const checkFavorites = useCallback(async () => {
    if (Array.isArray(questions) && questions.length > 0 && token && userId) {
      try {
        const favIds = favoriteIdSet(await checkFavoriteStatus(userId, token));
        const favoriteStatus = {};

        questions.forEach((question) => {
          if (question?.id) {
            favoriteStatus[question.id] = favIds.has(question.id);
          }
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

        setTimeout(() => {
          setNotification({ show: false, message: "", type: "" });
        }, 3000);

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

      setTimeout(() => {
        setNotification({ show: false, message: "", type: "" });
      }, 3000);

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

      setTimeout(() => {
        setNotification({ show: false, message: "", type: "" });
      }, 3000);
    }
  };

  const handleSubmit = useCallback(async () => {
    setShowSubmitConfirmation(false);

    if (isViewOnlyMode) return;
    // No double submit (timer auto-submit + click, or Retry spam).
    if (submittingRef.current) return;

    if (!userId) {
      setError("User ID not found. Please log in again.");
      return;
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      setError("No questions available to submit.");
      return;
    }

    try {
      const score = calculateScore();
      const correct = calculateCorrectAnswers();
      const wrong = calculateWrongAnswers();
      const accuracy = calculateAccuracy();
      const resultsBySubject = calculateResultsBySubject();
      const resultsByType = calculateResultsByType();
      const resultsByChapter = calculateResultsByChapter();
      if (frozenTimeTakenRef.current === null) {
        frozenTimeTakenRef.current = formatTime(totalTime - timeLeft);
      }
      const timeTaken = frozenTimeTakenRef.current;
      const unanswered = questions.length - Object.keys(userAnswers).length;

      const resultData = {
        userId: parseInt(userId, 10),
        score,
        totalMarks: questions.length * 4,
        answered: Object.keys(userAnswers).length,
        correct,
        wrong,
        unanswered,
        accuracy,
        totalTimeTaken: timeTaken,
        resultsByType,
        resultsByChapter,
        resultsBySubject,
        // Per-question answers (same as the app). The backend uses these to
        // fill the Error Book (wrong → added, correct → removed) and the
        // analytics "Weak Topics". Compact — no question text.
        responses: questions
          .filter((q) => q && Number.isInteger(Number(q.id)))
          .map((q) => {
            const userOption = userAnswers[q.id] ?? null;
            return {
              id: Number(q.id),
              userOption,
              isCorrect: userOption ? userOption === q.correctOption : null,
              topicId: q.topicId ?? null,
              topic: q.topic ?? null,
              chapterId: q.chapterId,
              chapter: q.chapter,
              subjectId: q.subjectId,
              rawSubject: q.subject,
            };
          }),
      };

      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError(null);
      await saveTestResult(resultData);

      // Save to localStorage for My Tests history
      const testRecord = {
        id: Date.now(),
        date: new Date().toISOString(),
        testName: currentTestName || "custom-test",
        questions,
        userAnswers,
        score,
        totalMarks: questions.length * 4,
        correct,
        wrong,
        unanswered,
        accuracy,
        timeTaken,
        resultsBySubject,
        resultsByType,
      };
      try {
        const existing = JSON.parse(localStorage.getItem("myTests") || "[]");
        existing.unshift(testRecord);
        localStorage.setItem("myTests", JSON.stringify(existing.slice(0, 20)));
      } catch (storageError) {
        console.error("Failed to save test to history:", storageError);
      }

      setShowResults(true);
    } catch (error) {
      // Keep the test (and every answer) on screen with a Retry — this used
      // to set the page error and redirect to the dashboard after 3s.
      console.error("Failed to save test result:", error);
      setSubmitError("Couldn't save your result. Check your connection and try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [
    isViewOnlyMode,
    userId,
    questions,
    userAnswers,
    currentTestName,
    calculateScore,
    calculateCorrectAnswers,
    calculateWrongAnswers,
    calculateAccuracy,
    calculateResultsByType,
    calculateResultsByChapter,
    calculateResultsBySubject,
    formatTime,
    totalTime,
    timeLeft,
    saveTestResult,
  ]);

  const showSubmitConfirmationPopup = useCallback(() => {
    setShowSubmitConfirmation(true);
  }, []);

  useEffect(() => {
    let timer;

    if (
      !showInstructionPopup &&
      !showResults &&
      !isViewOnlyMode &&
      Array.isArray(questions) &&
      questions.length > 0
    ) {
      const start = timerStartValue({ timeLeft, totalTime, timeUp: timeUpRef.current });
      if (start === null) return undefined; // time is up — stay stopped
      if (start !== timeLeft) setTimeLeft(start);

      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            timeUpRef.current = true;
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [showInstructionPopup, showResults, isViewOnlyMode, questions, totalTime, handleSubmit]);

  /* Leave guard (app parity): while a test is in progress, closing the tab
     asks the browser to confirm, and Back opens "Leave test?". */
  const testInProgress =
    questions.length > 0 && !showInstructionPopup && !showResults && !showAnswer && !isViewOnlyMode;
  useEffect(() => {
    if (!testInProgress) return undefined;
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.history.pushState({ testSentinel: true }, "");
    const onPop = () => {
      if (leavingRef.current) return;
      window.history.pushState({ testSentinel: true }, "");
      setConfirmLeave(true);
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("popstate", onPop);
    };
  }, [testInProgress]);

  const leaveTest = () => {
    leavingRef.current = true;
    setConfirmLeave(false);
    navigate("/user/dashboard", { replace: true });
  };

  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;

    const loadQuestions = async () => {
      try {
        // Replay / view-answers mode: use saved questions directly
        if (savedTestData?.questions?.length > 0) {
          setCurrentTestName(savedTestData.testName || "custom-test");
          setQuestions(savedTestData.questions);
          if (savedTestData.mode === "view-answers") {
            setUserAnswers(savedTestData.userAnswers || {});
            setShowAnswer(true);
            setIsViewOnlyMode(true);
            setShowInstructionPopup(false);
          }
          setSavedTestData(null);
          setLoading(false);
          return;
        }

        if (!testData) {
          setError("Test data is not available. Please go back and try again.");
          setLoading(false);
          navigate("/user/dashboard");
          return;
        }

        setCurrentTestName(testData.testname);

        let testQuestions = [];

        switch (testData.testname) {
          case "full-portion":
            testQuestions = (await fetchFullTestQuestion())?.data || [];
            break;

          case "portion-full-test":
            if (!portionId) {
              setError("Portion ID is missing. Please go back and try again.");
              setLoading(false);
              navigate("/dashboard");
              return;
            }
            testQuestions =
              (await fetchFullTestByPortion(portionId))?.data || [];
            break;

          case "custom-test":
            if (!portionId || !chapterIds?.length) {
              setError(
                "Portion ID or Chapter IDs are missing. Please go back and try again."
              );
              setLoading(false);
              navigate("/dashboard");
              return;
            }

            const customQuestions = await fetchCustomTestQuestions(
              portionId,
              chapterIds,
              questionLimit
            );
            testQuestions = customQuestions || [];
            break;

          default:
            setError("Invalid test type. Please go back and try again.");
            setLoading(false);
            navigate("/dashboard");
            return;
        }

        const deduplicatedQuestions = testQuestions.filter(
          (question, index, self) =>
            index === self.findIndex((q) => q.id === question.id)
        );

        const formattedQuestions = deduplicatedQuestions.map((question) => {
          // Subject
          const subjectName =
            question.subject?.name?.trim?.() ||
            (typeof question.subject === "string"
              ? question.subject.trim()
              : "") ||
            (question.subjectId ? `Subject ${question.subjectId}` : null);

          // Chapter
          const chapterName =
            question.chapter?.name?.trim?.() ||
            (typeof question.chapter === "string"
              ? question.chapter.trim()
              : "") ||
            (question.chapterId ? `Chapter ${question.chapterId}` : null);

          // ✅ Type (always keep separate from chapter)
          let typeName =
            question.questionType?.name?.trim?.() ||
            question.type?.name?.trim?.() ||
            (typeof question.questionType === "string"
              ? question.questionType.trim()
              : "") ||
            (typeof question.type === "string" ? question.type.trim() : "") ||
            null;

          // ✅ Fallbacks based on test type
          if (!typeName) {
            if (testData?.testname === "custom-test") {
              typeName = "Custom Test";
            } else if (testData?.testname === "portion-full-test") {
              typeName = "Portion Test";
            } else {
              typeName = "General";
            }
          }

          return {
            id: question.id || "N/A",
            question: question.question || "No question text available",
            image: question.image || null,
            options: [
              question.optionA || "Option A",
              question.optionB || "Option B",
              question.optionC || "Option C",
              question.optionD || "Option D",
            ],
            correctOption: question.correctOption || "N/A",
            hint: question.hint || "No hint available",
            hintImage: question.hintImage || null,

            // ✅ Keep them cleanly separated
            typeId: question.questionTypeId || question.typeId || "general",
            type: typeName, // <-- Correctly stored now
            subject: subjectName || "General",
            subjectId: question.subjectId || "general",
            chapter: chapterName || "General",
            chapterId: question.chapterId || "general",
            // for analytics "Weak Topics" (saved in responses)
            topicId: question.topicId ?? null,
            topic: (typeof question.topic === "object" ? question.topic?.name : question.topic) || question.topicName || null,
          };

        });

        setQuestions(formattedQuestions);
      } catch (err) {
        console.error("Failed to fetch questions:", err);
        setLoadFailed(true);
        setError("Couldn't load the test. Check your connection and try again.");
      } finally {
        setLoading(false);
      }
    };

    loadQuestions();
  }, [reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const retryLoad = () => {
    hasLoadedRef.current = false;
    setLoadFailed(false);
    setError(null);
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  if (loading) {
    return <CommonLoader fullScreen />;
  }

  if (error) {
    return (
      <div className="container py-10 flex justify-center px-4">
        <div className="bg-white rounded-2xl shadow-md max-w-sm w-full p-6 text-center">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Couldn&apos;t open the test</h2>
          <p className="text-sm text-gray-600 mb-5">{error}</p>
          <div className="flex flex-col gap-2">
            {loadFailed && (
              <button
                type="button"
                onClick={retryLoad}
                className="w-full py-2.5 rounded-xl bg-primary text-white font-semibold hover:bg-primary-hover"
              >
                Try again
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/user/dashboard")}
              className="w-full py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50"
            >
              Back to dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion =
    Array.isArray(filteredQuestions) && filteredQuestions[currentQuestionIndex]
      ? filteredQuestions[currentQuestionIndex]
      : null;

  return (
    <div className="px-4 sm:px-10 md:px-10 lg:px-20 pt-6">
      {submitError && !showResults && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg bg-red-600 text-white rounded-xl shadow-lg px-4 py-3 flex items-center justify-between gap-3"
          role="alert"
        >
          <span className="text-sm">{submitError}</span>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="shrink-0 bg-white text-red-700 font-semibold text-sm px-3 py-1.5 rounded-lg disabled:opacity-60"
          >
            {submitting ? "Saving…" : "Retry"}
          </button>
        </div>
      )}

      <Modal
        open={confirmLeave}
        dismissible={false}
        size="sm"
        title="Leave test?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmLeave(false)}>Stay</Button>
            <Button variant="danger" onClick={leaveTest}>Leave</Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">Your test is still running. If you leave now, your answers will be lost.</p>
      </Modal>

      {/* Must be answered with a button — never closes on an outside click */}
      <Modal
        open={showSubmitConfirmation}
        dismissible={false}
        size="sm"
        title="Confirm submission"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowSubmitConfirmation(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} loading={submitting}>
              Submit Test
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Are you sure you want to submit the test? You won&apos;t be able to make changes after submission.
        </p>
      </Modal>

      <ReportQuestionModal
        reportModal={reportModal}
        setReportModal={setReportModal}
        options={REPORT_OPTIONS}
        onSubmit={handleReportQuestion}
      />

      {showResults && showAnswer === false && showResultsModal === false && (
        <TestResults
          calculateScore={calculateScore}
          totalTime={totalTime}
          totalMarks={questions.length * 4}
          timeLeft={timeLeft}
          formatTime={formatTime}
          userAnswers={userAnswers}
          questions={questions}
          calculateCorrectAnswers={calculateCorrectAnswers}
          calculateWrongAnswers={calculateWrongAnswers}
          calculateAccuracy={calculateAccuracy}
          resultsBySubject={calculateResultsBySubject()}
          resultsByType={calculateResultsByType()}
          onShowAnswers={(value) => {
            setShowAnswer(value);
          }}
        />
      )}

      {showInstructionPopup && (
        <TestInstructions setShowInstructionPopup={setShowInstructionPopup} />
      )}

      <TestHeader />
      {showAnswer === true && (
        <BackButton
          className="mt-3"
          onClick={() => {
            if (isViewOnlyMode) {
              navigate("/user/my-tests");
            } else {
              setShowAnswer(false);
              setShowResults(true);
              setShowResultsModal(false);
            }
          }}
        />
      )}
      {showAnswer === false && (
        <BackButton className="mt-1" onClick={() => navigate("/user/dashboard", { replace: true })} />
      )}
      {Array.isArray(questions) &&
        questions.length > 0 &&
        !showInstructionPopup && (
          <div className="test_containers">
            <div className="test_container1 relative">
              <TestTimer
                timeLeft={timeLeft}
                totalTime={totalTime}
                formatTime={formatTime}
                getUniqueSubjects={getUniqueSubjects}
                subjectFilter={subjectFilter}
                setSubjectFilter={setSubjectFilter}
                showSubmitConfirmationPopup={showSubmitConfirmationPopup}
                showAnswer={showAnswer}
                onShowAnswers={(value) => {
                  if (isViewOnlyMode && value === false) {
                    navigate("/user/my-tests");
                  } else {
                    setShowAnswer(value);
                  }
                }}
                onReportQuestion={() => {
                  setReportModal({
                    show: true,
                    selectedOptions: [],
                    additionalMessage: "",
                    questionId: currentQuestion?.id || null,
                  });
                }}
              />

              {currentQuestion && (
                <TestQuestion
                  question={currentQuestion}
                  userAnswers={userAnswers}
                  handleAnswer={handleAnswer}
                  currentQuestionIndex={currentQuestionIndex}
                  filteredQuestions={filteredQuestions}
                  isFavorite={favoriteQuestions[currentQuestion.id]}
                  toggleFavorite={toggleFavorite}
                  onShowAnswers={showAnswer}
                  ai={{ sourceType: "mock" }}
                  onReportQuestion={() => {
                    setReportModal({
                      show: true,
                      selectedOptions: [],
                      additionalMessage: "",
                      questionId: currentQuestion.id,
                    });
                  }}
                />
              )}

              <TestNavigation
                currentQuestionIndex={currentQuestionIndex}
                filteredQuestions={filteredQuestions}
                handlePrevious={handlePrevious}
                handleNext={handleNext}
                toggleMarkAsReview={toggleMarkAsReview}
                markedQuestions={markedQuestions}
                question={currentQuestion}
                getUniqueSubjects={getUniqueSubjects}
                subjectFilter={subjectFilter}
                onShowAnswers={showAnswer}
                onSubmit={showSubmitConfirmationPopup}
                current={currentQuestionIndex}
              />
            </div>
            <div className="test_container2">
              <TestSidebar
                filteredQuestions={filteredQuestions}
                userAnswers={userAnswers}
                visitedQuestions={visitedQuestions}
                markedQuestions={markedQuestions}
                handleQuestionNavigation={handleQuestionNavigation}
                questionNavRefs={questionNavRefs}
                onShowAnswers={showAnswer}
              />
            </div>
          </div>
        )}

      {notification.show && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification((prev) => ({ ...prev, show: false }))}
        />
      )}
    </div>
  );
}
