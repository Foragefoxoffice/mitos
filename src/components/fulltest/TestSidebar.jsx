"use client";
import React, { useEffect } from "react";

export const TestSidebar = ({
  filteredQuestions,
  userAnswers,
  visitedQuestions,
  markedQuestions,
  handleQuestionNavigation,
  questionNavRefs,
  onShowAnswers,
  current = null,
}) => {
  // Navigate to first question when show answers mode is activated
  useEffect(() => {
    if (onShowAnswers && filteredQuestions.length > 0) {
      handleQuestionNavigation(0);
    }
  }, [onShowAnswers, filteredQuestions.length, handleQuestionNavigation]);

  return (
    <>
      <ul className="answer_label">
        {onShowAnswers ? (
          <>
            <li className="text-green-600 after:bg-green-600">Correct</li>
            <li className="text-red-600 after:bg-red-600">Wrong</li>
            <li className="text-amber-600 after:bg-amber-600">Un-answered</li>
          </>
        ) : (
          <>
            <li className="text-primary after:bg-primary">Answered</li>
            <li className="text-ink after:bg-amber-600">Un-answered</li>
            <li className="notvisited-label after:bg-primary-soft">Not visited</li>
            <li className="text-review after:bg-review">Mark for Review</li>
          </>
        )}
      </ul>
      <div className="grid grid-cols-5 gap-3 max-h-[60vh] overflow-y-auto p-1 place-items-center">
        {filteredQuestions.map((question, index) => {
          const isAnswered = userAnswers[question.id] !== undefined;
          const isVisited = visitedQuestions[question.id] !== undefined;
          const isMarked = !!markedQuestions[question.id]; // un-marking sets false, not undefined
          const isCorrect = userAnswers[question.id] === question.correctOption;

          // Palette colours match the legend above.
          let buttonColor = "bg-primary-soft";
          let buttonText = "text-primary";

          if (onShowAnswers) {
            if (isAnswered) {
              buttonColor = isCorrect ? "bg-green-600" : "bg-red-600";
              buttonText = "text-white";
            } else {
              // Legend says un-answered = amber (was light blue — mismatch)
              buttonColor = "bg-amber-600";
              buttonText = "text-white";
            }
          } else {
            // Original coloring logic when not showing answers
            if (isAnswered) {
              buttonColor = "bg-primary";
              buttonText = "text-white";
            } else if (isVisited) {
              buttonColor = "bg-amber-600 text-white";
            }
            if (isMarked) {
              buttonColor = "bg-review text-white";
            }
          }

          return (
            <button
              key={question.id}
              ref={(el) => (questionNavRefs.current[index] = el)}
              onClick={() => handleQuestionNavigation(index)}
              className={`aspect-square w-full max-w-[50px] rounded-full flex items-center justify-center focus:outline-none ${buttonColor} ${buttonText} ${current === index ? "ring-2 ring-offset-2 ring-primary/40" : ""}`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </>
  );
};
