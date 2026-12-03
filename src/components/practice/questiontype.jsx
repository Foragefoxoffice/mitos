"use client";
import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";
import {
  fetchQuestionType,
  fetchQuestionBychapter,
} from "../../utils/api";
import { useSelectedQuestionTypes } from "../../contexts/SelectedQuestionTypesContext";
import PremiumPopup from "../PremiumPopup";
import CommonLoader from "../commonLoader";
import KeyInfo from "../KeyInfo";
import { FiArrowRight, FiCheck, FiLock } from "react-icons/fi";

// Special question types that should appear at the end
const SPECIAL_BOTTOM_ORDER = [
  "Previous Year Questions",
  "Previous Year Questions-Part 1",
  "Previous Year Questions-Part 2",
  "Assertion & Reason Questions",
  "Picture Based Questions",
  "Match Questions",
  "NCERT Exemplar Questions",
];

const getSpecialRank = (name = "") => {
  const i = SPECIAL_BOTTOM_ORDER.findIndex(
    (t) => t.toLowerCase() === name.toLowerCase().trim()
  );
  return i === -1 ? -1 : i;
};

/* ---------------------------------------------------
   🔐 ACCESS LOGIC
   Guest → restricted
   Registered → restricted
   Trial (active) → unrestricted
   Premium (active) → unrestricted
--------------------------------------------------- */
const isRestrictedUser = () => {
  if (typeof window === "undefined") return true;

  // 1️⃣ Check if user is a guest (no token)
  const token = localStorage.getItem("token");
  if (!token) return true;

  const role = (localStorage.getItem("role") || "").toUpperCase();
  if (role === "GUEST") return true;

  // 2️⃣ Get user data from localStorage
  const stored = localStorage.getItem("user");
  if (!stored) return true;

  let user;
  try {
    user = JSON.parse(stored);
  } catch {
    return true;
  }

  const status = (user.status || "").toUpperCase();
  const now = new Date();

  // 3️⃣ Check PREMIUM status with active expiry
  if (status === "PREMIUM") {
    const premiumExpiry = user.premiumExpiry ? new Date(user.premiumExpiry) : null;
    if (premiumExpiry && premiumExpiry > now) return false;
    return true;
  }

  // 4️⃣ Check TRIALED status with active trial
  if (status === "TRIALED") {
    const trialEndsAt = user.trialEndsAt ? new Date(user.trialEndsAt) : null;
    if (trialEndsAt && trialEndsAt > now) return false;
    return true;
  }

  // 5️⃣ REGISTERED (no premium/trial) → restricted
  if (status === "REGISTERED") return true;

  // 6️⃣ Default: restrict unknown statuses
  return true;
};

export default function QuestiontypePage() {
  const { chapterId } = useParams();
  const { searchTerm } = useOutletContext();
  const navigate = useNavigate();

  const {
    selectedQuestionTypes,
    setSelectedQuestionTypes,
    setChapterId,
  } = useSelectedQuestionTypes();

  const [availableQuestionTypes, setAvailableQuestionTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectAll, setSelectAll] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [typeCounts, setTypeCounts] = useState({}); // questionTypeId → questions in this chapter

  // clear selections when chapter changes
  useEffect(() => {
    setSelectedQuestionTypes([]);
    setSelectAll(false);
    if (chapterId) setChapterId(chapterId);
  }, [chapterId, setSelectedQuestionTypes, setChapterId]);

  // load question types for chapter
  useEffect(() => {
    if (!chapterId) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const questionsResponse = await fetchQuestionBychapter(chapterId);
        const questionsData = questionsResponse.data;
        if (!Array.isArray(questionsData)) {
          throw new Error("Invalid questions data format");
        }

        const counts = {};
        questionsData.forEach((q) => { counts[q.questionTypeId] = (counts[q.questionTypeId] || 0) + 1; });
        setTypeCounts(counts);

        const questionTypeIdsInChapter = [
          ...new Set(questionsData.map((q) => q.questionTypeId)),
        ];

        const typesResponse = await fetchQuestionType();
        const allQuestionTypes = typesResponse.data;
        if (!Array.isArray(allQuestionTypes)) {
          throw new Error("Invalid question types data format");
        }

        const chapterQuestionTypes = allQuestionTypes.filter((type) =>
          questionTypeIdsInChapter.includes(type.id)
        );

        // Apply smart sorting based on user restriction status
        const restricted = isRestrictedUser();
        let sorted;

        if (restricted) {
          // Free regular types
          const freeRegular = chapterQuestionTypes.filter(
            (t) => !t.isPremium && getSpecialRank(t.name) === -1
          );

          // Free special types
          const freeSpecial = chapterQuestionTypes
            .filter((t) => !t.isPremium && getSpecialRank(t.name) !== -1)
            .sort((a, b) => getSpecialRank(a.name) - getSpecialRank(b.name));

          // Premium regular types
          const premiumRegular = chapterQuestionTypes.filter(
            (t) => t.isPremium && getSpecialRank(t.name) === -1
          );

          // Premium special types
          const premiumSpecial = chapterQuestionTypes
            .filter((t) => t.isPremium && getSpecialRank(t.name) !== -1)
            .sort((a, b) => getSpecialRank(a.name) - getSpecialRank(b.name));

          sorted = [...freeRegular, ...freeSpecial, ...premiumRegular, ...premiumSpecial];
        } else {
          // Premium users: normal then special
          const normalTypes = chapterQuestionTypes.filter(
            (t) => getSpecialRank(t.name) === -1
          );

          const specialTypes = chapterQuestionTypes
            .filter((t) => getSpecialRank(t.name) !== -1)
            .sort((a, b) => getSpecialRank(a.name) - getSpecialRank(b.name));

          sorted = [...normalTypes, ...specialTypes];
        }

        setSelectedQuestionTypes([]);
        setSelectAll(false);

        setAvailableQuestionTypes(sorted);
      } catch (err) {
        console.error("Failed to fetch data:", err);
        setError("Unable to load question types. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [chapterId, setSelectedQuestionTypes]);

  // 🔎 filter by search term
  const filteredQuestionTypes = useMemo(() => {
    const term = searchTerm?.trim().toLowerCase();
    if (!term) return availableQuestionTypes;
    return availableQuestionTypes.filter((t) =>
      String(t.name || "").toLowerCase().includes(term)
    );
  }, [availableQuestionTypes, searchTerm]);

  // reset selection when filtered list changes
  useEffect(() => {
    setSelectedQuestionTypes([]);
    setSelectAll(false);
  }, [filteredQuestionTypes, setSelectedQuestionTypes]);

  const handleCheckboxChange = (questionType) => {
    const restricted = isRestrictedUser();
    const isLocked = restricted && questionType.isPremium;
    if (isLocked) {
      setShowPopup(true);
      return;
    }

    const id = questionType.id;
    if (selectedQuestionTypes.includes(id)) {
      setSelectedQuestionTypes(selectedQuestionTypes.filter((i) => i !== id));
      setSelectAll(false);
    } else {
      const updated = [...selectedQuestionTypes, id];
      setSelectedQuestionTypes(updated);

      const allowedCount = filteredQuestionTypes.filter(
        (t) => !restricted || !t.isPremium
      ).length;
      if (updated.length === allowedCount) setSelectAll(true);
    }
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedQuestionTypes([]);
    } else {
      const restricted = isRestrictedUser();
      const allowed = filteredQuestionTypes.filter(
        (type) => !restricted || !type.isPremium
      );
      setSelectedQuestionTypes(allowed.map((type) => type.id));
    }
    setSelectAll(!selectAll);
  };

  const startTest = () => {
    if (selectedQuestionTypes.length > 0) {
      navigate(`/user/practice`, { state: { source: "types" } });
    }
  };

  const noMatches =
    !loading && !error && filteredQuestionTypes.length === 0 && searchTerm?.trim();

  const restricted = isRestrictedUser();
  const allowedCount = filteredQuestionTypes.filter((t) => !restricted || !t.isPremium).length;

  return (
    <div className="p-4 pb-28">
      <KeyInfo>
        Avoid mistakes in unfamiliar NEET formats. Tap any term or ask <b className="font-semibold">Mitos AI</b> for instant help.
      </KeyInfo>
      {/* Same layout as "Attempt by Topic" (components/practice/topics.jsx) */}
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <h1 className="text-xl md:text-2xl font-bold text-ink">Attempt by Question Type</h1>
        {!loading && !error && filteredQuestionTypes.length > 0 && !restricted && (
          <button type="button" onClick={handleSelectAll}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              selectAll ? "bg-primary border-primary text-white" : "bg-surface border-line text-ink hover:border-primary/50"}`}>
            <span className={`w-4 h-4 rounded flex items-center justify-center border ${selectAll ? "bg-white border-white text-primary" : "border-line"}`}>
              {selectAll && <FiCheck size={12} />}
            </span>
            All types ({filteredQuestionTypes.length})
          </button>
        )}
      </div>

      {loading && <CommonLoader />}
      {error && <p className="text-center pt-10 text-red-600">{error}</p>}

      {!loading && !error && noMatches && (
        <p className="text-center pt-10 text-ink-muted">No types match your search.</p>
      )}
      {!loading && !error && !noMatches && filteredQuestionTypes.length === 0 && (
        <p className="text-center pt-10 text-ink-muted">No question types available for this chapter.</p>
      )}

      {!loading && !error && !noMatches && filteredQuestionTypes.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredQuestionTypes.map((type) => {
            const locked = restricted && type.isPremium;
            const selected = selectedQuestionTypes.includes(type.id);
            const count = typeCounts[type.id];
            return (
              <div key={type.id}
                role="checkbox" aria-checked={selected} tabIndex={0}
                onClick={() => handleCheckboxChange(type)}
                onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); handleCheckboxChange(type); } }}
                className={`group rounded-xl border p-4 flex items-start gap-3 cursor-pointer transition shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  selected ? "border-primary bg-primary-soft" : "border-line bg-surface hover:border-primary/40 hover:shadow-md"
                } ${locked ? "opacity-70" : ""}`}>
                <span className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition ${
                  selected ? "bg-primary border-primary text-white" : "border-line bg-surface group-hover:border-primary/60"}`}>
                  {selected ? <FiCheck size={13} /> : locked ? <FiLock size={11} className="text-ink-muted" /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink leading-snug">{type.name}</p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {count != null && <span className="text-xs text-ink-muted">{count} questions</span>}
                    {locked && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-100 rounded-full px-2 py-0.5">
                        <FiLock size={11} /> Premium
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky practice bar — same as the topics screen */}
      {!loading && !error && filteredQuestionTypes.length > 0 && (
        <div className="sticky bottom-4 mt-6 z-10">
          <div className="mx-auto max-w-xl rounded-2xl bg-surface border border-line shadow-lg px-4 py-3 flex items-center gap-3">
            <p className="text-sm text-ink flex-1 min-w-0">
              {selectedQuestionTypes.length
                ? <><span className="font-bold">{selectedQuestionTypes.length}</span> of {allowedCount} types selected</>
                : <span className="text-ink-muted">Select question types to practise</span>}
            </p>
            <button type="button" onClick={startTest} disabled={!selectedQuestionTypes.length}
              className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold px-5 py-2.5">
              Let's Practice <FiArrowRight />
            </button>
          </div>
        </div>
      )}

      {showPopup && <PremiumPopup onClose={() => setShowPopup(false)} />}
    </div>
  );
}
