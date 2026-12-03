"use client";
import React, { useState, useEffect } from "react";
import { FiPlayCircle, FiCheckCircle, FiFileText, FiCheck, FiLock, FiArrowRight } from "react-icons/fi";
import TopicVideoModal from "../topic/TopicVideoModal";
import { useChapterTopicExtras } from "../topic/useChapterTopicExtras";
import { useNavigate, useParams, useOutletContext } from "react-router-dom";
import { fetchTopics, fetchQuestionByTopic, fetchTopicsWithCounts } from "../../utils/api";
import { useSelectedTopics } from "../../contexts/SelectedTopicsContext";
import axios from "axios";
import PremiumPopup from "../PremiumPopup";
import CommonLoader from "../commonLoader";
import KeyInfo from "../KeyInfo";

// Special topics → always last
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
    // If premium and expiry is in the future → unrestricted
    if (premiumExpiry && premiumExpiry > now) return false;
    // If premium but expired → restricted
    return true;
  }

  // 4️⃣ Check TRIALED status with active trial
  if (status === "TRIALED") {
    const trialEndsAt = user.trialEndsAt ? new Date(user.trialEndsAt) : null;
    // If trial and expiry is in the future → unrestricted
    if (trialEndsAt && trialEndsAt > now) return false;
    // If trial but expired → restricted
    return true;
  }

  // 5️⃣ REGISTERED (no premium/trial) → restricted
  if (status === "REGISTERED") return true;

  // 6️⃣ Default: restrict unknown statuses
  return true;
};

export default function TopicsPage() {
  const { chapterId } = useParams();
  const { videos, completed, pdfs } = useChapterTopicExtras(chapterId, { withPdfs: true });
  const [openVideo, setOpenVideo] = useState(null);
  const { searchTerm } = useOutletContext();
  const navigate = useNavigate();

  const [topics, setTopics] = useState([]);
  const [filteredTopics, setFilteredTopics] = useState([]);
  const [chapterName, setChapterName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectAll, setSelectAll] = useState(false);
  const [showPopup, setShowPopup] = useState(false);

  const { selectedTopics, setSelectedTopics } = useSelectedTopics();

  useEffect(() => {
    const loadTopics = async () => {
      try {
        setLoading(true);

        const response = await fetchTopics(chapterId);
        const { data, chapterName } = response;

        setChapterName(chapterName);

        const counts = await fetchTopicsWithCounts(chapterId).catch(() => null);
        const countById = Array.isArray(counts) ? Object.fromEntries(counts.map((t) => [t.id, t.questionCount])) : null;
        const topicsWithQuestions = countById
          ? data.map((t) => ({ ...t, questionCount: countById[t.id] ?? 0 }))
          : await Promise.all(
          data.map(async (topic) => {
            try {
              const res = await fetchQuestionByTopic(topic.id);
              let count = 0;

              if (Array.isArray(res?.data)) count = res.data.length;
              else if (Array.isArray(res)) count = res.length;

              return { ...topic, questionCount: count };
            } catch {
              return { ...topic, questionCount: 0 };
            }
          })
        );

        setTopics(topicsWithQuestions);

        const valid = topicsWithQuestions.filter((t) => t.questionCount > 0);
        setFilteredTopics(valid);
      } catch (err) {
        setError("Unable to load topics.");
      } finally {
        setLoading(false);
      }
    };

    if (chapterId) loadTopics();
  }, [chapterId]);

  // Search filtering
  useEffect(() => {
    const term = searchTerm?.trim().toLowerCase() || "";
    const valid = topics.filter((t) => t.questionCount > 0);

    const result = term
      ? valid.filter((t) => t.name.toLowerCase().includes(term))
      : valid;

    setFilteredTopics(result);
  }, [topics, searchTerm]);

  // Reset all selections when list changes
  useEffect(() => {
    setSelectedTopics([]);
    setSelectAll(false);
  }, [filteredTopics]);

  const handleCheckboxChange = (topic) => {
    if (isRestrictedUser() && topic.isPremium) {
      setShowPopup(true);
      return;
    }

    if (selectedTopics.includes(topic.id)) {
      setSelectedTopics(selectedTopics.filter((id) => id !== topic.id));
      setSelectAll(false);
    } else {
      const updated = [...selectedTopics, topic.id];

      const allowedCount = filteredTopics.filter(
        (t) => !isRestrictedUser() || !t.isPremium
      ).length;

      setSelectedTopics(updated);

      if (updated.length === allowedCount) setSelectAll(true);
    }
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedTopics([]);
    } else {
      const allowed = filteredTopics.filter(
        (t) => !isRestrictedUser() || !t.isPremium
      );
      setSelectedTopics(allowed.map((t) => t.id));
    }
    setSelectAll(!selectAll);
  };

  const startTest = () => {
    if (selectedTopics.length === 0) {
      alert("Please select at least one topic.");
      return;
    }
    navigate("/user/practice", { state: { source: "topics" } });
  };

  const noMatches =
    !loading && !error && filteredTopics.length === 0 && searchTerm?.trim();

  /* ---------------------------------------------------
     ✅ SORTING LOGIC
     For restricted users (Guest + Registered):
       1. Free regular topics
       2. Free special topics (ordered by SPECIAL_BOTTOM_ORDER)
       3. Premium regular topics
       4. Premium special topics (ordered by SPECIAL_BOTTOM_ORDER)
     
     For premium users:
       1. Regular topics
       2. Special topics (ordered by SPECIAL_BOTTOM_ORDER)
  --------------------------------------------------- */
  const restricted = isRestrictedUser();

  let orderedTopics = [];

  // 🟦 If user is GUEST or REGISTERED → FREE FIRST, then apply special ordering within each group
  if (restricted) {
    // Free regular topics (not special)
    const freeRegular = filteredTopics.filter(
      (t) => !t.isPremium && getSpecialRank(t.name) === -1
    );

    // Free special topics (ordered by SPECIAL_BOTTOM_ORDER)
    const freeSpecial = filteredTopics
      .filter((t) => !t.isPremium && getSpecialRank(t.name) !== -1)
      .sort((a, b) => getSpecialRank(a.name) - getSpecialRank(b.name));

    // Premium regular topics (not special)
    const premiumRegular = filteredTopics.filter(
      (t) => t.isPremium && getSpecialRank(t.name) === -1
    );

    // Premium special topics (ordered by SPECIAL_BOTTOM_ORDER)
    const premiumSpecial = filteredTopics
      .filter((t) => t.isPremium && getSpecialRank(t.name) !== -1)
      .sort((a, b) => getSpecialRank(a.name) - getSpecialRank(b.name));

    orderedTopics = [...freeRegular, ...freeSpecial, ...premiumRegular, ...premiumSpecial];
  }

  // 🟩 If PREMIUM user → normal topics first, special last
  else {
    const normalTopics = filteredTopics.filter(
      (t) => getSpecialRank(t.name) === -1
    );

    const specialTopics = filteredTopics
      .filter((t) => getSpecialRank(t.name) !== -1)
      .sort((a, b) => getSpecialRank(a.name) - getSpecialRank(b.name));

    orderedTopics = [...normalTopics, ...specialTopics];
  }


  const allowedCount = filteredTopics.filter((t) => !restricted || !t.isPremium).length;

  const openNotes = (topic) => {
    const list = pdfs[topic.id] || [];
    if (restricted && list.every((p) => p.isPremium)) { setShowPopup(true); return; }
    navigate(`/user/study/topics/${topic.id}/materials`);
  };
  const openVideoFor = (topic) => {
    const v = videos[topic.id];
    if (restricted && v.isPremium) { setShowPopup(true); return; }
    setOpenVideo(v);
  };

  return (
    <div className="p-4 pb-28">
      <KeyInfo>
        NEET repeats concepts in different question formats - practice all to avoid surprises. Tap any term or ask <b className="font-semibold">Mitos AI</b> for instant help.
      </KeyInfo>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div className="min-w-0">
          <h1 className="text-xl md:text-2xl font-bold text-ink">Attempt by Topic</h1>
          {chapterName && <p className="text-sm text-ink-muted mt-0.5 truncate">{chapterName}</p>}
        </div>
        {!loading && !error && filteredTopics.length > 0 && !restricted && (
          <button type="button" onClick={handleSelectAll}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              selectAll ? "bg-primary border-primary text-white" : "bg-surface border-line text-ink hover:border-primary/50"}`}>
            <span className={`w-4 h-4 rounded flex items-center justify-center border ${selectAll ? "bg-white border-white text-primary" : "border-line"}`}>
              {selectAll && <FiCheck size={12} />}
            </span>
            Full chapter ({filteredTopics.length} topics)
          </button>
        )}
      </div>

      {loading && <CommonLoader />}
      {error && <p className="text-center pt-10 text-red-600">{error}</p>}

      {!loading && !error && noMatches && (
        <p className="text-center pt-10 text-ink-muted">No topics match your search.</p>
      )}

      {!loading && !error && !noMatches && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {orderedTopics.map((topic) => {
            const locked = restricted && topic.isPremium;
            const selected = selectedTopics.includes(topic.id);
            const done = completed.has(topic.id);
            const video = videos[topic.id];
            const notes = pdfs[topic.id];
            return (
              <div key={topic.id}
                role="checkbox" aria-checked={selected} tabIndex={0}
                onClick={() => handleCheckboxChange(topic)}
                onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); handleCheckboxChange(topic); } }}
                className={`group relative rounded-xl border p-4 flex flex-col gap-3 cursor-pointer transition shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                  selected ? "border-primary bg-primary-soft" : "border-line bg-surface hover:border-primary/40 hover:shadow-md"
                } ${locked ? "opacity-70" : ""}`}>
                <div className="flex items-start gap-3">
                  <span className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition ${
                    selected ? "bg-primary border-primary text-white" : "border-line bg-surface group-hover:border-primary/60"}`}>
                    {selected ? <FiCheck size={13} /> : locked ? <FiLock size={11} className="text-ink-muted" /> : null}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink leading-snug">{topic.name}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="text-xs text-ink-muted">{topic.questionCount} questions</span>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-100 rounded-full px-2 py-0.5">
                          <FiCheckCircle size={12} /> Completed
                        </span>
                      )}
                      {locked && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-100 rounded-full px-2 py-0.5">
                          <FiLock size={11} /> Premium
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {(video || notes) && (
                  <div className="flex flex-wrap gap-2 mt-auto pt-3 border-t border-line">
                    {video && (
                      <button type="button" onClick={(e) => { e.stopPropagation(); openVideoFor(topic); }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 hover:bg-accent/20 text-accent text-xs font-semibold px-3 py-1.5">
                        <FiPlayCircle size={14} /> Video
                      </button>
                    )}
                    {notes && (
                      <button type="button" onClick={(e) => { e.stopPropagation(); openNotes(topic); }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft hover:bg-primary/15 text-primary text-xs font-semibold px-3 py-1.5">
                        <FiFileText size={14} /> Notes{notes.length > 1 ? ` (${notes.length})` : ""}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky practice bar */}
      {!loading && !error && filteredTopics.length > 0 && (
        <div className="sticky bottom-4 mt-6 z-10">
          <div className="mx-auto max-w-xl rounded-2xl bg-surface border border-line shadow-lg px-4 py-3 flex items-center gap-3">
            <p className="text-sm text-ink flex-1 min-w-0">
              {selectedTopics.length
                ? <><span className="font-bold">{selectedTopics.length}</span> of {allowedCount} topics selected</>
                : <span className="text-ink-muted">Select topics to practise</span>}
            </p>
            <button type="button" onClick={startTest} disabled={!selectedTopics.length}
              className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold px-5 py-2.5">
              Let's Practice <FiArrowRight />
            </button>
          </div>
        </div>
      )}

      {showPopup && <PremiumPopup onClose={() => setShowPopup(false)} />}
      <TopicVideoModal
        video={openVideo}
        onClose={() => setOpenVideo(null)}
        onPractice={restricted ? null : () => {
          const id = openVideo.topicId;
          setOpenVideo(null);
          setSelectedTopics([id]);
          navigate("/user/practice", { state: { source: "topics" } });
        }}
      />
    </div>
  );
}
