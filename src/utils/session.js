// Pure session helpers used by utils/api.js (no axios import, so they're
// unit-testable). Mirrors the mobile app's single-device session handling.

export const REVOKED_MESSAGE =
  "You've been logged out because this account was used on another device.";

const REASON_KEY = "logoutReason";
const MAX_NETWORK_RETRIES = 2;

// Backend answers 401 { code: "SESSION_REVOKED" } (API or refresh) when a
// newer login on another device replaced this session.
export function isSessionRevoked(err) {
  return err?.response?.data?.code === "SESSION_REVOKED";
}

// Only a real 401/403 from the server means "your login is no longer valid".
// A failure with no response (offline, timeout) must NOT log the user out.
export function isAuthFailure(err) {
  const status = err?.response?.status;
  return status === 401 || status === 403;
}

// Retry only idempotent GETs that never got a response. POSTs (test
// submit, payments) are never retried automatically — no double-send.
export function shouldRetry(config, err, attempt) {
  if (err?.response) return false;
  const method = String(config?.method || "get").toLowerCase();
  if (method !== "get") return false;
  return attempt < MAX_NETWORK_RETRIES;
}

export function retryDelay(attempt) {
  return 1000 * (attempt + 1);
}

// Survives the redirect to /login (sessionStorage), read exactly once.
export function setLogoutReason(msg) {
  if (!msg) return;
  try { sessionStorage.setItem(REASON_KEY, msg); } catch { /* ignore */ }
}

export function takeLogoutReason() {
  try {
    const msg = sessionStorage.getItem(REASON_KEY);
    if (msg) sessionStorage.removeItem(REASON_KEY);
    return msg || null;
  } catch {
    return null;
  }
}

// 403s that mean "you can't have this" (locked test, deleted account) — NOT
// an expired login, so the API client must not try a token refresh.
const NON_AUTH_CODES = new Set(["TEST_LOCKED", "ACCOUNT_DELETED"]);
export function isNonAuthForbidden(err) {
  return NON_AUTH_CODES.has(err?.response?.data?.code);
}
