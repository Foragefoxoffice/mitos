import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  REVOKED_MESSAGE,
  isSessionRevoked,
  isAuthFailure,
  shouldRetry,
  retryDelay,
  setLogoutReason,
  takeLogoutReason,
} from "./session";

function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

beforeEach(() => {
  vi.stubGlobal("sessionStorage", memoryStorage());
});

describe("REVOKED_MESSAGE", () => {
  it("matches the backend copy exactly", () => {
    expect(REVOKED_MESSAGE).toBe(
      "You've been logged out because this account was used on another device."
    );
  });
});

describe("isSessionRevoked", () => {
  it("detects SESSION_REVOKED", () => {
    expect(isSessionRevoked({ response: { status: 401, data: { code: "SESSION_REVOKED" } } })).toBe(true);
  });
  it("is false for other errors", () => {
    expect(isSessionRevoked({ response: { status: 401, data: {} } })).toBe(false);
    expect(isSessionRevoked({})).toBe(false);
    expect(isSessionRevoked(new Error("No refresh token"))).toBe(false);
  });
});

describe("isAuthFailure", () => {
  it("is true only for a real 401/403 response", () => {
    expect(isAuthFailure({ response: { status: 401 } })).toBe(true);
    expect(isAuthFailure({ response: { status: 403 } })).toBe(true);
    expect(isAuthFailure({ response: { status: 500 } })).toBe(false);
  });
  it("is false when there is no response (network down)", () => {
    expect(isAuthFailure({})).toBe(false);
    expect(isAuthFailure(new Error("Network Error"))).toBe(false);
  });
});

describe("shouldRetry", () => {
  it("retries a GET with no response, up to 2 times", () => {
    expect(shouldRetry({ method: "get" }, {}, 0)).toBe(true);
    expect(shouldRetry({ method: "get" }, {}, 1)).toBe(true);
    expect(shouldRetry({ method: "get" }, {}, 2)).toBe(false);
  });
  it("treats a missing method as GET", () => {
    expect(shouldRetry({}, {}, 0)).toBe(true);
  });
  it("never retries a POST (test submit must not double-send)", () => {
    expect(shouldRetry({ method: "post" }, {}, 0)).toBe(false);
  });
  it("does not retry when the server answered", () => {
    expect(shouldRetry({}, { response: { status: 500 } }, 0)).toBe(false);
  });
});

describe("retryDelay", () => {
  it("backs off 1s then 2s", () => {
    expect(retryDelay(0)).toBe(1000);
    expect(retryDelay(1)).toBe(2000);
  });
});

describe("logout reason", () => {
  it("is read once then cleared", () => {
    setLogoutReason("bye");
    expect(takeLogoutReason()).toBe("bye");
    expect(takeLogoutReason()).toBeNull();
  });
  it("keeps the last message when set twice (two tabs)", () => {
    setLogoutReason("first");
    setLogoutReason("second");
    expect(takeLogoutReason()).toBe("second");
  });
  it("ignores empty reasons", () => {
    setLogoutReason(null);
    expect(takeLogoutReason()).toBeNull();
  });
});

import { isNonAuthForbidden } from "./session";
describe("isNonAuthForbidden (403s that are not about the login)", () => {
  it("is true for TEST_LOCKED and ACCOUNT_DELETED", () => {
    expect(isNonAuthForbidden({ response: { status: 403, data: { code: "TEST_LOCKED" } } })).toBe(true);
    expect(isNonAuthForbidden({ response: { status: 403, data: { code: "ACCOUNT_DELETED" } } })).toBe(true);
  });
  it("is false for a plain 401/403", () => {
    expect(isNonAuthForbidden({ response: { status: 403, data: {} } })).toBe(false);
    expect(isNonAuthForbidden({})).toBe(false);
  });
});
