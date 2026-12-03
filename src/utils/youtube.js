// YouTube link → { id, vertical } so videos can play inside the web app
// (embedded player) instead of sending students off to YouTube.
// vertical = Shorts (9:16). Returns null for anything that isn't a video link.
const HOSTS = /^(www\.|m\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)$/i;
const ID = /^[A-Za-z0-9_-]{11}$/;

export function youtubeInfo(url) {
  if (!url || typeof url !== "string") return null;
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
  } catch {
    return null;
  }
  if (!HOSTS.test(u.hostname)) return null;
  const parts = u.pathname.split("/").filter(Boolean);
  let id = null;
  let vertical = false;
  if (/youtu\.be$/i.test(u.hostname)) id = parts[0];
  else if (parts[0] === "watch") id = u.searchParams.get("v");
  else if (["shorts", "embed", "live", "v"].includes(parts[0])) {
    id = parts[1];
    vertical = parts[0] === "shorts";
  }
  return id && ID.test(id) ? { id, vertical } : null;
}

/** Click handler helper: YouTube → play in-app via setVideo({url,title}) and
 * VideoModal; anything else (Drive, Vimeo…) → new tab as before. */
export function openVideo(url, title, setVideo) {
  if (youtubeInfo(url)) setVideo({ url, title });
  else if (url) window.open(url, "_blank", "noopener,noreferrer");
}
