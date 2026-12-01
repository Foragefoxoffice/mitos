import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { fetchTopicsWithPDF } from "../../utils/api";
import CommonLoader from "../commonLoader";
import { FiPlayCircle, FiFileText, FiCheckCircle, FiChevronRight } from "react-icons/fi";
import TopicVideoModal from "../topic/TopicVideoModal";
import { useChapterTopicExtras } from "../topic/useChapterTopicExtras";

// ✅ Special topics that must always appear LAST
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
    (t) => t.toLowerCase() === String(name).toLowerCase().trim()
  );
  return i === -1 ? -1 : i;
};

export default function MeterialsTopicsPage({
  selectedChapter,
  onTopicSelect,
  searchTerm = "",
}) {
  const { chapterId } = useParams();
  const { videos, completed } = useChapterTopicExtras(chapterId);
  const [openVideo, setOpenVideo] = useState(null);

  const [topics, setTopics] = useState([]);
  const [chapterName, setChapterName] = useState(selectedChapter?.name || "");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const navigate = useNavigate();

  // ✅ Study materials are FREE for all users - no restrictions
  const isLocked = (topic) => {
    return false; // All topics are unlocked in study materials
  }

  // ✅ fetch topics (keep from API)
  useEffect(() => {
    const loadTopicsWithPDFs = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!chapterId) {
          setLoading(false);
          setError("No chapter selected.");
          return;
        }

        const resp = await fetchTopicsWithPDF(chapterId);
        const payload = resp?.data || {};
        const list = Array.isArray(payload.topics) ? payload.topics : [];

        if (selectedChapter?.name) setChapterName(selectedChapter.name);

        setTopics(list);

        if (list.length === 0) {
          setError("No topics with PDFs found in this chapter.");
        }
      } catch (err) {
        console.error("Failed to fetch topics with PDFs:", err);
        setError("Unable to load topics. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    loadTopicsWithPDFs();
  }, [chapterId, selectedChapter?.name]);

  // 🔎 search filter
  const filteredTopics = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return topics;
    return topics.filter((t) =>
      String(t.name || "")
        .toLowerCase()
        .includes(term)
    );
  }, [topics, searchTerm]);

  // ✅ order logic: lower ID first, special topics always last
  const orderedTopics = useMemo(() => {
    const normal = filteredTopics
      .filter((t) => getSpecialRank(t.name) === -1)
      .sort((a, b) => a.id - b.id); // sort by lower ID first

    const special = filteredTopics
      .filter((t) => getSpecialRank(t.name) !== -1)
      .sort((a, b) => getSpecialRank(a.name) - getSpecialRank(b.name));

    return [...normal, ...special];
  }, [filteredTopics]);

  // ✅ navigation - all topics are free, no restrictions
  const handleGoToMaterials = (topic) => {
    navigate(`/user/study/topics/${topic.id}/materials`);
    if (onTopicSelect) onTopicSelect(topic);
  };

  const noMatches =
    !loading &&
    !error &&
    filteredTopics.length === 0 &&
    searchTerm.trim().length > 0;

  return (
    <div className="p-4 pb-24">
      <div className="mb-5 min-w-0">
        <h1 className="text-xl md:text-2xl font-bold text-ink">Study Materials</h1>
        {chapterName && <p className="text-sm text-ink-muted mt-0.5 truncate">{chapterName}</p>}
      </div>

      {loading && <CommonLoader />}
      {error && <p className="text-center pt-10 text-red-600">{error}</p>}

      {!loading && !error && noMatches && (
        <p className="text-center pt-10 text-ink-muted">No topics match your search.</p>
      )}

      {!loading && !error && !noMatches && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {orderedTopics.map((topic) => {
            const count = topic.pdf?.length || 0;
            const video = videos[topic.id];
            const done = completed.has(topic.id);
            return (
              <div key={topic.id} role="button" tabIndex={0}
                onClick={() => handleGoToMaterials(topic)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleGoToMaterials(topic); } }}
                className="group rounded-xl border border-line bg-surface p-4 flex flex-col gap-3 cursor-pointer shadow-sm transition hover:border-primary/40 hover:shadow-md outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-lg bg-primary-soft text-primary flex items-center justify-center shrink-0">
                    <FiFileText size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink leading-snug">{topic.name}</p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="text-xs text-ink-muted">{count} {count === 1 ? "PDF" : "PDFs"}</span>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-100 rounded-full px-2 py-0.5">
                          <FiCheckCircle size={12} /> Completed
                        </span>
                      )}
                    </div>
                  </div>
                  <FiChevronRight className="text-ink-muted group-hover:text-primary shrink-0 mt-1" />
                </div>
                <div className="flex flex-wrap gap-2 mt-auto pt-3 border-t border-line">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft text-primary text-xs font-semibold px-3 py-1.5">
                    <FiFileText size={14} /> Open notes
                  </span>
                  {video && (
                    <button type="button" onClick={(e) => { e.stopPropagation(); setOpenVideo(video); }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 hover:bg-accent/20 text-accent text-xs font-semibold px-3 py-1.5">
                      <FiPlayCircle size={14} /> Video
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TopicVideoModal video={openVideo} onClose={() => setOpenVideo(null)} />
    </div>
  );
}
