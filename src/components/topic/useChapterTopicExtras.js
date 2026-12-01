import { useEffect, useState } from "react";
import { fetchTopicVideosByChapter, fetchChapterProgress, fetchTopicsWithPDF } from "../../utils/api";

// Per-chapter extras for topic lists: videos by topic, topics I completed,
// and (withPdfs) PDF notes by topic.
export function useChapterTopicExtras(chapterId, { withPdfs = false } = {}) {
  const [videos, setVideos] = useState({}); // topicId -> video
  const [completed, setCompleted] = useState(new Set());
  const [pdfs, setPdfs] = useState({}); // topicId -> [pdf]
  useEffect(() => {
    let alive = true;
    if (!chapterId) return undefined;
    if (withPdfs) {
      fetchTopicsWithPDF(chapterId)
        .then((r) => {
          if (!alive) return;
          const list = r?.data?.topics || [];
          setPdfs(Object.fromEntries(list.filter((t) => t.pdf?.length).map((t) => [t.id, t.pdf])));
        })
        .catch(() => {});
    }
    const loggedIn = (() => { try { return !!localStorage.getItem("token"); } catch { return false; } })();
    if (loggedIn) {
      fetchTopicVideosByChapter(chapterId)
        .then((list) => { if (alive) setVideos(Object.fromEntries((list || []).map((v) => [v.topicId, v]))); })
        .catch(() => {});
      fetchChapterProgress(chapterId)
        .then((p) => { if (alive) setCompleted(new Set(p?.completedTopicIds || [])); })
        .catch(() => {});
    }
    return () => { alive = false; };
  }, [chapterId, withPdfs]);
  return { videos, completed, pdfs };
}
