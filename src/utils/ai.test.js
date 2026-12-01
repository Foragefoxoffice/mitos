import { describe, it, expect } from "vitest";
import { highlightTermsInHtml, applyTranslation, chatPrompts, SIMILAR_QUESTION_PROMPT } from "./ai";

const span = (id, w) => `<span class="ai-term" data-term="${id}">${w}</span>`;

describe("highlightTermsInHtml", () => {
  it("wraps a term in plain text (case-insensitive, keeps original case)", () => {
    expect(highlightTermsInHtml("<p>The Cell divides</p>", [{ id: 1, term: "cell" }])).toBe(`<p>The ${span(1, "Cell")} divides</p>`);
  });
  it("never touches tags/attributes or LaTeX", () => {
    const html = '<img alt="cell"> $cell$ \\(cell\\) $$cell$$ cell';
    expect(highlightTermsInHtml(html, [{ id: 1, term: "cell" }])).toBe(`<img alt="cell"> $cell$ \\(cell\\) $$cell$$ ${span(1, "cell")}`);
  });
  it("prefers the longest term", () => {
    expect(highlightTermsInHtml("cell wall", [{ id: 1, term: "cell" }, { id: 2, term: "cell wall" }])).toBe(span(2, "cell wall"));
  });
  it("does not match inside a bigger word", () => {
    expect(highlightTermsInHtml("cells", [{ id: 1, term: "cell" }])).toBe("cells");
  });
  it("respects Hindi word boundaries", () => {
    expect(highlightTermsInHtml("कोशिका विभाजन", [{ id: 3, term: "कोशिका" }])).toBe(`${span(3, "कोशिका")} विभाजन`);
    expect(highlightTermsInHtml("कोशिकाओं", [{ id: 3, term: "कोशिका" }])).toBe("कोशिकाओं");
  });
  it("uses the Hindi `match` text when given", () => {
    expect(highlightTermsInHtml("माइटोकॉन्ड्रिया", [{ id: 5, term: "mitochondria", match: "माइटोकॉन्ड्रिया" }])).toBe(span(5, "माइटोकॉन्ड्रिया"));
  });
});

describe("applyTranslation", () => {
  it("falls back per field and keeps options positional", () => {
    const q = { id: 1, question: "Q", options: ["a", "b", "", "d"], hint: "h" };
    expect(applyTranslation(q, { question: "प्र", optionA: "अ", optionB: "", hint: null })).toMatchObject({
      question: "प्र", options: ["अ", "b", "", "d"], hint: "h",
    });
    expect(applyTranslation(q, null)).toBe(q);
  });
});

it("chatPrompts", () => {
  expect(chatPrompts({ hasAnswered: false })).not.toContain("Explain the correct answer");
  expect(chatPrompts({ hasAnswered: true })).toContain(SIMILAR_QUESTION_PROMPT);
  expect(chatPrompts({ general: true })[0]).toMatch(/weakest topic/);
});

import { formatAiReply } from "./ai";
describe("formatAiReply", () => {
  it("turns blank lines into paragraphs and single newlines into <br>", () => {
    expect(formatAiReply("One\nTwo\n\nThree")).toBe("<p>One<br>Two</p><p>Three</p>");
  });
  it("puts inline 'Step N:' on its own bold line", () => {
    expect(formatAiReply("Intro. Step 1: Read it. Step 2: Solve.")).toBe(
      "<p>Intro.</p><p><strong>Step 1:</strong> Read it.</p><p><strong>Step 2:</strong> Solve.</p>"
    );
  });
  it("renders **bold** and bullet / numbered lists", () => {
    expect(formatAiReply("**Key** idea\n- a\n- b")).toBe("<p><strong>Key</strong> idea</p><ul><li>a</li><li>b</li></ul>");
    expect(formatAiReply("1. first\n2. second")).toBe("<ol><li>first</li><li>second</li></ol>");
  });
  it("leaves LaTeX alone", () => {
    expect(formatAiReply("Use $x^2$ here")).toBe("<p>Use $x^2$ here</p>");
  });
  it("highlights a key takeaway", () => {
    expect(formatAiReply("The key takeaway for your exam: check the link.")).toBe(
      '<p class="ai-takeaway">The key takeaway for your exam: check the link.</p>'
    );
  });
});
