"use client";
import React, { useState, useEffect } from "react";
import { fetchSubjects, fetchChapter } from "@/utils/api";
import { useNavigate, useOutletContext } from "react-router-dom";
import CommonLoader from "../commonLoader";
import KeyInfo from "../KeyInfo";

export default function MeterialsSubject() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingSubjectId, setLoadingSubjectId] = useState(null);

  const { searchTerm } = useOutletContext(); // ✅ search input from Dashboard
  const navigate = useNavigate();

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const subjectsData = await fetchSubjects();
        if (!Array.isArray(subjectsData))
          throw new Error("Invalid data format received");

        const subjectsWithChapters = await Promise.all(
          subjectsData.map(async (subject) => {
            try {
              const chapters = await fetchChapter(subject.id);
              return {
                ...subject,
                chapterCount: Array.isArray(chapters) ? chapters.length : 0,
              };
            } catch {
              return { ...subject, chapterCount: 0 };
            }
          })
        );

        // ✅ Sort: 11th before 12th, and within each → Bio > Phy > Chem
        const sortedSubjects = subjectsWithChapters.sort((a, b) => {
          const isA11th = a.name.includes("11th");
          const isB11th = b.name.includes("11th");
          if (isA11th !== isB11th) return isA11th ? -1 : 1;

          const order = { Biology: 1, Physics: 2, Chemistry: 3 };
          const rank = (name) =>
            name.includes("Biology")
              ? order.Biology
              : name.includes("Physics")
              ? order.Physics
              : name.includes("Chemistry")
              ? order.Chemistry
              : 4;

          return rank(a.name) - rank(b.name);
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

  // 🔎 Filter by dashboard search
  const filteredSubjects = subjects.filter((s) =>
    String(s.name || "").toLowerCase().includes(searchTerm?.trim().toLowerCase())
  );

  const handleSubjectClick = (subject) => {
    setLoadingSubjectId(subject.id);
    setTimeout(() => {
      navigate(`/user/dashboard/study/subjects/${subject.id}/chapters`);
      setLoadingSubjectId(null);
    }, 800);
  };

  // Subject colours are theme tokens (src/index.css); "-dark" = text shade.
  const subjectStyles = {
    "11th Biology": { image: "/images/practice/study4.png", bgColor: "bg-bio11", buttonTextColor: "text-bio11-dark", spinnerColor: "var(--color-bio11-dark)" },
    "11th Physics": { image: "/images/practice/study5.png", bgColor: "bg-phy11", buttonTextColor: "text-phy11-dark", spinnerColor: "var(--color-phy11-dark)" },
    "11th Chemistry": { image: "/images/practice/study3.png", bgColor: "bg-chem11", buttonTextColor: "text-chem11-dark", spinnerColor: "var(--color-chem11-dark)" },
    "12th Biology": { image: "/images/practice/study1.png", bgColor: "bg-bio12", buttonTextColor: "text-bio12-dark", spinnerColor: "var(--color-bio12-dark)" },
    "12th Physics": { image: "/images/practice/study2.png", bgColor: "bg-phy12", buttonTextColor: "text-phy12-dark", spinnerColor: "var(--color-phy12-dark)" },
    "12th Chemistry": { image: "/images/practice/study6.png", bgColor: "bg-chem12", buttonTextColor: "text-chem12-dark", spinnerColor: "var(--color-chem12-dark)" },
  };

  return (
    <div className="p-4">
      <KeyInfo>NCERT-aligned notes with exam-focused explanations</KeyInfo>
      {loading && <CommonLoader />}
      {error && <p className="text-red-500 text-center">{error}</p>}

      {!loading && !error && (
        <>
          {filteredSubjects.length === 0 ? (
            <p className="text-center pt-10">
              No subjects match your search.
            </p>
          ) : (
            <div className="subject_cards">
              {filteredSubjects.map((subject) => (
                <div
                  key={subject.id}
                  className={`subject_card ${
                    subjectStyles[subject.name]?.bgColor || "bg-gray-200"
                  }`}
                >
                  <div className="subject-card-inner study-material-card">
                    <div>
                      <h2>{subject.name}</h2>
                      <p className="text-sm text-white"  >
                        {subject.chapterCount} Chapters
                      </p>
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
                    className={`mt-4 px-4 py-2 rounded-full font-semibold bg-white ${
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
                      "Learn by Chapter"
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
