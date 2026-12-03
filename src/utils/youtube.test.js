import { describe, it, expect } from "vitest";
import { youtubeInfo } from "./youtube";

describe("youtubeInfo", () => {
  it("reads a Shorts link (vertical)", () => {
    expect(youtubeInfo("https://youtube.com/shorts/9MnuYGE21C0")).toEqual({ id: "9MnuYGE21C0", vertical: true });
    expect(youtubeInfo("https://www.youtube.com/shorts/9MnuYGE21C0?feature=share")).toEqual({ id: "9MnuYGE21C0", vertical: true });
  });
  it("reads watch, youtu.be, embed, live and mobile links", () => {
    const id = "dQw4w9WgXcQ";
    for (const url of [
      `https://www.youtube.com/watch?v=${id}`,
      `https://m.youtube.com/watch?v=${id}&t=30s`,
      `https://youtu.be/${id}?si=abc`,
      `https://www.youtube.com/embed/${id}`,
      `https://www.youtube-nocookie.com/embed/${id}`,
      `https://www.youtube.com/live/${id}`,
      `youtube.com/watch?v=${id}`,
    ]) {
      expect(youtubeInfo(url)).toEqual({ id, vertical: false });
    }
  });
  it("returns null for non-YouTube or broken links", () => {
    expect(youtubeInfo("https://vimeo.com/123")).toBeNull();
    expect(youtubeInfo("https://example.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeInfo("https://www.youtube.com/channel/UC123")).toBeNull();
    expect(youtubeInfo("")).toBeNull();
    expect(youtubeInfo(null)).toBeNull();
  });
});
