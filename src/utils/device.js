// Stable per-browser device identity for single-device login.
// The backend (utils/session.js) compares deviceId to decide whether a login
// is the same device re-logging in or a different device (409
// ALREADY_LOGGED_IN). Kept in localStorage and NEVER cleared on logout, so
// logging out and back in on this browser counts as the same device.

const KEY = "deviceId";

function randomId() {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  } catch { /* fall through */ }
  let s = "";
  for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

export function getDeviceId() {
  try {
    const existing = localStorage.getItem(KEY);
    if (existing) return existing;
    const fresh = randomId();
    localStorage.setItem(KEY, fresh);
    return fresh;
  } catch {
    // Storage blocked (private mode etc.) — still send an id for this load.
    return randomId();
  }
}

export function getDeviceLabel(ua = (typeof navigator !== "undefined" ? navigator.userAgent : "")) {
  if (!ua) return "Web browser";

  let browser = null;
  if (/Edg\//.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/.test(ua)) browser = "Opera";
  else if (/Chrome\/|CriOS\//.test(ua)) browser = "Chrome";
  else if (/Firefox\/|FxiOS\//.test(ua)) browser = "Firefox";
  else if (/Safari\//.test(ua)) browser = "Safari";

  let os = null;
  if (/iPhone/.test(ua)) os = "iPhone";
  else if (/iPad/.test(ua)) os = "iPad";
  else if (/Android/.test(ua)) os = "Android";
  else if (/Windows/.test(ua)) os = "Windows";
  else if (/Mac OS X|Macintosh/.test(ua)) os = "Mac";
  else if (/Linux/.test(ua)) os = "Linux";

  if (browser && os) return `${browser} on ${os}`;
  return browser || os || "Web browser";
}
