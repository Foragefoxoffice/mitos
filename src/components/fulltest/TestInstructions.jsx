import React from "react";

export const TestInstructions = ({ setShowInstructionPopup }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-page w-full max-w-4xl rounded-2xl overflow-auto md:overflow-hidden h-[100%] md:h-auto shadow-lg flex flex-col md:flex-row">
        {/* Left Side - Images */}
        <div className="w-[90%] border border-line md:w-1/2 bg-surface p-4 m-6 grid rounded-xl justify-items-center text-center">
          <img
            src="/images/practice/Instructions-logo.png"
            alt="Instructions Logo"
            className="w-50 h-auto object-contain"
          />
          <img
            src="/images/practice/Instructions.png"
            alt="Instructions Banner"
            className="w-full h-auto object-contain"
          />
        </div>

        {/* Right Side - Instructions */}
        <div className="w-full md:w-1/2 p-6 bg-page relative">
          <h2 className="text-xl md:text-4xl font-bold text-white bg-primary px-4 py-3 rounded-xl mb-4 text-center">
            Instructions
          </h2>

          <ul className="text-sm space-y-2 text-ink list-decimal pl-5">
            <li className="pb-4">
              Each correctly answered question carries 4 marks.
            </li>
            <li className="pb-4">
              Each wrongly answered question deducts 1 mark.
            </li>
            <li className="pb-4">
              4 buttons for navigation: <strong>“Previous Question”</strong>,{" "}
              <strong>“Mark for Review”</strong>, <strong>“Next”</strong>,{" "}
              <strong>“Questions”</strong>.
            </li>
            <li className="pb-4">
              Questions will have a pop-up box for navigating to any subject or
              question.
            </li>
            <li className="pb-4">
              Timer will be based on NEET standard (Approx 1 minute per
              question).
            </li>
            <li className="pb-4">
              No corrections can be made after submitting the exam.
            </li>
          </ul>

          <div className="mt-4 mb-2 text-center">
            <span className="inline-block px-6 py-2 text-lg md:text-xl font-extrabold tracking-wide bg-primary-soft text-primary rounded-full">
              🎯 Best of Luck! 🎯
            </span>
          </div>

          {/* Buttons */}
          <div className="mt-6 flex justify-between">
            <a
              href="/user/dashboard"
              className="bg-surface border border-line text-primary px-8 py-2 rounded-xl font-semibold hover:bg-primary-soft"
            >
              Back
            </a>
            <button
              onClick={() => setShowInstructionPopup(false)}
              className="bg-primary hover:bg-primary-hover text-white px-6 py-2 font-semibold shadow-sm rounded-xl cursor-pointer"
            >
              Start Test
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
