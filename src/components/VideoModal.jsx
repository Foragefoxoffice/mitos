import { FiExternalLink } from "react-icons/fi";
import { Modal } from "./ui";
import { youtubeInfo } from "../utils/youtube";

// Plays a YouTube video (incl. Shorts) inside the web app. `video` = { url, title }.
// Shorts get a tall 9:16 frame. Non-YouTube links never reach here — callers
// use openVideo() (utils/youtube.js), which falls back to a new tab for those.
export default function VideoModal({ video, onClose }) {
  const info = video ? youtubeInfo(video.url) : null;
  if (!info) return null;
  const title = video.title || "Video";
  return (
    <Modal open onClose={onClose} title={title} size={info.vertical ? "sm" : "lg"}
      footer={
        <a href={video.url} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline mr-auto">
          <FiExternalLink /> Open on YouTube
        </a>
      }>
      <div className={`relative w-full rounded-xl overflow-hidden bg-ink mx-auto ${
        info.vertical ? "aspect-[9/16] max-h-[70vh] max-w-[min(100%,calc(70vh*9/16))]" : "aspect-video"}`}>
        <iframe
          className="absolute inset-0 w-full h-full"
          src={`https://www.youtube-nocookie.com/embed/${info.id}?rel=0&modestbranding=1&autoplay=1&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    </Modal>
  );
}
