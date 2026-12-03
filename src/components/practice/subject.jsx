"use client";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchSubjects, fetchChapter } from "@/utils/api";
import CommonLoader from "../commonLoader";
import KeyInfo from "../KeyInfo";

export default function Subject() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingSubjectId, setLoadingSubjectId] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const subjectsData = await fetchSubjects();
        if (!Array.isArray(subjectsData)) {
          throw new Error("Invalid data format received");
        }

        // Fetch chapter counts
        const subjectsWithChapters = await Promise.all(
          subjectsData.map(async (subject) => {
            try {
              const chapters = await fetchChapter(subject.id);
              return {
                ...subject,
                chapterCount: Array.isArray(chapters) ? chapters.length : 0,
              };
            } catch {
              return { ...subject, chapterCount: "0" };
            }
          })
        );

        // Sort subjects (11th first, then Bio > Phy > Chem)
        const sortedSubjects = subjectsWithChapters.sort((a, b) => {
          const isA11th = a.name.includes("11th");
          const isB11th = b.name.includes("11th");

          if (isA11th !== isB11th) return isA11th ? -1 : 1;

          const subjectOrder = { Biology: 1, Physics: 2, Chemistry: 3 };
          const getRank = (name) => {
            if (name.includes("Biology")) return subjectOrder.Biology;
            if (name.includes("Physics")) return subjectOrder.Physics;
            if (name.includes("Chemistry")) return subjectOrder.Chemistry;
            return 4;
          };

          return getRank(a.name) - getRank(b.name);
        });

        setSubjects(sortedSubjects);
      } catch (err) {
        console.error("Failed to fetch subjects:", err);
        setError("Unable to load subjects. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    loadSubjects();
  }, []);

  const handleSubjectClick = (subject) => {
    setLoadingSubjectId(subject.id);
    setTimeout(() => {
      // 👇 navigate to chapters route
      navigate(`/user/dashboard/practice/${subject.id}/chapters`);
      setLoadingSubjectId(null);
    }, 1000);
  };

  // Subject colours are theme tokens (src/index.css, --color-bio11 …).
  const subjectStyles = {
    "11th Biology": { image: "/images/practice/11th-biology.svg", bgColor: "bg-bio11", buttonTextColor: "text-bio11", spinnerColor: "var(--color-bio11)" },
    "11th Physics": { image: "/images/practice/11th-physics.svg", bgColor: "bg-phy11", buttonTextColor: "text-phy11", spinnerColor: "var(--color-phy11)" },
    "11th Chemistry": { image: "/images/practice/11th-chemistry.svg", bgColor: "bg-chem11", buttonTextColor: "text-chem11", spinnerColor: "var(--color-chem11)" },
    "12th Biology": { image: "/images/practice/12th-biology.svg", bgColor: "bg-bio12", buttonTextColor: "text-bio12", spinnerColor: "var(--color-bio12)" },
    "12th Physics": { image: "/images/practice/12th-physics.svg", bgColor: "bg-phy12", buttonTextColor: "text-phy12", spinnerColor: "var(--color-phy12)" },
    "12th Chemistry": { image: "/images/practice/12th-chemistry.svg", bgColor: "bg-chem12", buttonTextColor: "text-chem12", spinnerColor: "var(--color-chem12)" },
  };

  return (
    <div className="p-4">
      <KeyInfo>
        Practice from <b className="font-semibold">50000+ NCERT Line by line questions</b>. Tap any term or ask <b className="font-semibold">Mitos AI</b> for instant 24×7 help while you practice.
      </KeyInfo>
      {loading && <CommonLoader />}
      {error && <p className="text-red-500 text-center">{error}</p>}

      {!loading && !error && (
        <div className="subject_cards">
          {subjects.map((subject) => (
            <div
              key={subject.id}
              className={`subject_card ${
                subjectStyles[subject.name]?.bgColor || "bg-gray-200"
              }`}
            >
              <div className="subject-card-inner">
                <div>
                  <h2>{subject.name}</h2>
                  <p className="text-sm text-white">{subject.chapterCount} Chapters</p>
                </div>
                <div>
                  <img
                    src={
                      subjectStyles[subject.name]?.image ||
                      "/images/practice/default.png"
                    }
                    alt={subject.name}
                  />
                </div>
              </div>

              <button
                disabled={loadingSubjectId === subject.id}
                onClick={() => handleSubjectClick(subject)}
                className={`mt-4 px-4 py-4 rounded-full font-semibold bg-white ${
                  subjectStyles[subject.name]?.buttonTextColor || "text-black"
                } transition-transform duration-100 ease-in-out hover:-translate-y-[2px]`}
              >
                {loadingSubjectId === subject.id ? (
                  <>
                    <svg
                      className="animate-spin h-5 w-5 inline-block mr-2"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke={
                          subjectStyles[subject.name]?.spinnerColor || "var(--color-ink)"
                        }
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill={
                          subjectStyles[subject.name]?.spinnerColor || "var(--color-ink)"
                        }
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    Loading...
                  </>
                ) : (
                  "Attempt By Chapter"
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
