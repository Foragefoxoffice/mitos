import { FiExternalLink } from "react-icons/fi";
import { Modal, Button } from "../ui";

// Topic explanation video (YouTube) with a "Practice this topic" shortcut.
// Embeds via youtube-nocookie; if embedding is blocked the link still works.
export default function TopicVideoModal({ video, onClose, onPractice }) {
  if (!video) return null;
  const title = video.topic?.name || "Topic video";
  return (
    <Modal open onClose={onClose} title={title} size="lg"
      footer={<>
        <a href={video.youtubeUrl} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline mr-auto">
          <FiExternalLink /> Watch on YouTube
        </a>
        {onPractice && <Button onClick={onPractice}>Practice this topic</Button>}
      </>}>
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-ink">
        <iframe
          className="absolute inset-0 w-full h-full"
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0&modestbranding=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    </Modal>
  );
}
