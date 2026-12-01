import React, { useMemo } from "react";
import Select from "react-select"; // ✅ Direct import, no dynamic/ssr nonsense

const customStyles = {
  control: (provided) => ({
    ...provided,
    borderRadius: "8px",
    width: "200px",
    border: "1px solid var(--color-line)",
    boxShadow: "none",
    fontWeight: "bold",
    padding: "5px",
    transition: "0.3s",
    "&:hover": {
      borderColor: "var(--color-primary)",
    },
  }),
  placeholder: (provided) => ({ ...provided, color: "var(--color-ink-muted)", fontSize: "14px" }),
  singleValue: (provided) => ({
    ...provided,
    color: "var(--color-primary)",
    fontWeight: "bold",
  }),
  menu: (provided) => ({
    ...provided,
    borderRadius: "8px",
    overflow: "hidden",
  }),
  option: (provided, state) => ({
    ...provided,
    // Theme tokens (src/index.css) — selected = brand, hover = soft brand
    backgroundColor: state.isSelected
      ? "var(--color-primary)"
      : state.isFocused
        ? "var(--color-primary-soft)"
        : "var(--color-surface)",
    color: state.isSelected ? "white" : "var(--color-ink)",
    padding: "10px",
    cursor: "pointer",
    "&:active": { backgroundColor: "var(--color-primary)", color: "white" },
  }),
};

export const TestTimer = ({
  totalTime,
  timeLeft,
  formatTime,
  getUniqueSubjects,
  subjectFilter,
  setSubjectFilter,
  showSubmitConfirmationPopup,
  onShowAnswers,
  showAnswer,
}) => {
  const subjectOrder = ["Physics", "Chemistry", "Biology"];

  const subjectOptions = useMemo(() => {
    const sortedSubjects = [...getUniqueSubjects].sort(
      (a, b) => subjectOrder.indexOf(a.name) - subjectOrder.indexOf(b.name)
    );

    return [
      { value: null, label: "All Subjects" },
      ...sortedSubjects.map((subject) => ({
        value: subject.id,
        label: subject.name,
      })),
    ];
  }, [getUniqueSubjects]);

  const handleSelectChange = (selectedOption) => {
    setSubjectFilter(selectedOption.value);
  };

  const selectedOption = useMemo(
    () =>
      subjectOptions.find((option) => option.value === subjectFilter) ||
      subjectOptions[0],
    [subjectOptions, subjectFilter]
  );

  const totalTimeTaken = totalTime - timeLeft;

  return (
    <div className="md:flex justify-between items-center">
      <p className="mt-2 mb-5 md:mb-0 flex items-center gap-2">
        <img width={30} src="/images/menuicon/time.png" alt="Time Icon" />
        <span className="text-red-600 font-semibold text-xl">
          {formatTime(showAnswer ? totalTimeTaken : timeLeft)} MIN
        </span>
      </p>

      <div className="flex items-center gap-4">
        {getUniqueSubjects.length > 0 && (
          <Select
            options={subjectOptions}
            value={selectedOption}
            onChange={handleSelectChange}
            styles={customStyles}
            isSearchable={false}
            className="p-2"
          />
        )}

        {showAnswer === false && (
          <button
            onClick={showSubmitConfirmationPopup}
            className="btn hover:text-white hover:border-none text-md cursor-pointer subbtn"
            style={{ padding: "6px 40px" }}
          >
            Submit
          </button>
        )}

        {showAnswer === true && (
          <button
            onClick={() => onShowAnswers?.(false)}
            className="btn whitespace-nowrap"
            style={{ padding: "0.5rem 3rem" }}
          >
            View Results
          </button>
        )}
      </div>
    </div>
  );
};
