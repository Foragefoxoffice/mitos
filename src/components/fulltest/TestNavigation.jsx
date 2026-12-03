"use client";
import { ArrowLeft } from "lucide-react";
import React from "react";
import { FaCheckCircle } from "react-icons/fa";

export const TestNavigation = ({
  currentQuestionIndex,
  filteredQuestions = [],
  handlePrevious,
  handleNext,
  toggleMarkAsReview,
  markedQuestions = {},
  question,
  getUniqueSubjects = [],
  subjectFilter,
  onShowAnswers,
  // Live test: on the very last question (All Subjects view) the button
  // becomes "Submit" and opens the same confirm popup as the top Submit.
  onSubmit,
}) => {
  // Get current subject position in the predefined order
  const subjectOrder = ["Physics", "Chemistry", "Biology"]; // Add all your subjects in order
  const sortedSubjects = [...getUniqueSubjects].sort(
    (a, b) => subjectOrder.indexOf(a.name) - subjectOrder.indexOf(b.name)
  );

  const currentSubjectIndex = subjectFilter
    ? sortedSubjects.findIndex((subj) => subj.id === subjectFilter)
    : -1;

  // Strict forward navigation conditions
  const isLastQuestion = currentQuestionIndex === filteredQuestions.length - 1;
  const hasNextSubject = currentSubjectIndex < sortedSubjects.length - 1;

  // Button text and behavior
  let nextButtonText = "Next";
  let nextAction = handleNext;

  // "All Subjects" view: the last question is the end of the test — there is
  // no next subject (the old check picked subjects[0] here → "Next: Physics").
  const atTestEnd = isLastQuestion && !subjectFilter;

  if (atTestEnd) {
    if (onSubmit && onShowAnswers === false) {
      nextButtonText = "Submit";
      nextAction = onSubmit;
    }
  } else if (isLastQuestion) {
    if (hasNextSubject) {
      nextButtonText = `Next: ${sortedSubjects[currentSubjectIndex + 1].name}`;
    } else if (subjectFilter) {
      nextButtonText = "All Subjects";
    }
  }

  // Disable next button only when at absolute end
  const disableNextButton =
    filteredQuestions.length === 0 ||
    (atTestEnd && nextAction !== onSubmit);

  return (
    <div className="nav_btns grid lg:flex lg:flex-wrap lg:flex-row flex-row-reverse gap-0 justify-around items-center mb-4">
      <button
        onClick={handlePrevious}
        className="bg-surface border border-line text-primary font-semibold cursor-pointer rounded-xl hover:bg-primary-soft flex md:flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={currentQuestionIndex === 0}
      >
        <ArrowLeft size={20} className="mr-2" /> Previous Questions
      </button>

      {onShowAnswers === false && (
        <button
          onClick={() => toggleMarkAsReview(question?.id)}
          className={`flex items-center cursor-pointer ${
            markedQuestions[question?.id]
              ? "bg-review text-white hover:opacity-90"
              : "bg-surface border border-line text-review hover:bg-primary-soft"
          } rounded-xl font-semibold`}
        >
          <FaCheckCircle size={20} className="mr-3" />{" "}
          {markedQuestions[question?.id] ? "Unmark Review" : "Mark as Review"}
        </button>
      )}

      <button
        onClick={nextAction}
        className="bg-primary cursor-pointer text-white font-semibold rounded-xl hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={disableNextButton}
      >
        {nextButtonText}
      </button>
    </div>
  );
};
