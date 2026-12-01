import { describe, it, expect, beforeEach, vi } from "vitest";
import { getDeviceId, getDeviceLabel } from "./device";

function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage());
});

describe("getDeviceId", () => {
  it("returns the same value on two calls and stores it", () => {
    const a = getDeviceId();
    const b = getDeviceId();
    expect(a).toBeTruthy();
    expect(b).toBe(a);
    expect(localStorage.getItem("deviceId")).toBe(a);
  });

  it("reuses an existing stored id", () => {
    localStorage.setItem("deviceId", "abc");
    expect(getDeviceId()).toBe("abc");
  });
});

describe("getDeviceLabel", () => {
  it("names Chrome on Windows", () => {
    const ua =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
    expect(getDeviceLabel(ua)).toBe("Chrome on Windows");
  });

  it("names Safari on iPhone", () => {
    const ua =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
    expect(getDeviceLabel(ua)).toBe("Safari on iPhone");
  });

  it("names Edge before Chrome", () => {
    const ua =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0";
    expect(getDeviceLabel(ua)).toBe("Edge on Windows");
  });

  it("falls back for an empty user agent", () => {
    expect(getDeviceLabel("")).toBe("Web browser");
  });
});
