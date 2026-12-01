// Pure AI helpers (ported from the app's utils/highlightTerms.js + chat prompts).

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// LaTeX spans left untouched: $$…$$, $…$, \(…\), \[…\]
const MATH_SPAN_PATTERN = /(\$\$[\s\S]*?\$\$|\$[^$\n]*?\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g;
// Word characters incl. Devanagari letters/marks (not danda) for Hindi boundaries.
const WORD_CHARS = "\\w\\u0900-\\u0963\\u0966-\\u097F";

/** Wrap dictionary terms in <span class="ai-term" data-term="id"> — never inside tags or LaTeX. */
export function highlightTermsInHtml(html, terms) {
  if (!html || !terms?.length) return html || "";
  const keyFor = new Map();
  for (const t of terms) {
    const text = (t.match || t.term || "").trim();
    if (text && !keyFor.has(text.toLowerCase())) {
      keyFor.set(text.toLowerCase(), t.id != null ? String(t.id) : text.toLowerCase());
    }
  }
  if (keyFor.size === 0) return html;
  const sorted = [...keyFor.keys()].sort((a, b) => b.length - a.length); // longest first
  const pattern = new RegExp(
    `(^|[^${WORD_CHARS}])(${sorted.map(escapeRegex).join("|")})(?![${WORD_CHARS}])`,
    "gi"
  );
  const highlightPlain = (text) =>
    text.replace(pattern, (whole, before, match) =>
      `${before}<span class="ai-term" data-term="${keyFor.get(match.toLowerCase())}">${match}</span>`);
  return html
    .split(/(<[^>]+>)/g)
    .map((part) =>
      part.startsWith("<")
        ? part
        : part.split(MATH_SPAN_PATTERN).map((seg, i) => (i % 2 === 1 ? seg : highlightPlain(seg))).join("")
    )
    .join("");
}

/** Overlay a Hindi translation; each field falls back to English. options stay positional A–D. */
export function applyTranslation(question, translation) {
  if (!question || !translation) return question;
  const pick = (t, e) => (t != null && String(t).trim() !== "" ? t : e);
  const opts = Array.isArray(question.options) ? question.options : [];
  return {
    ...question,
    question: pick(translation.question, question.question),
    options: ["optionA", "optionB", "optionC", "optionD"].map((k, i) => pick(translation[k], opts[i] ?? "")),
    hint: pick(translation.hint, question.hint),
  };
}

export const SIMILAR_QUESTION_PROMPT = "Give me a similar question";
const PROMPTS_BEFORE = ["Explain this question", "Explain this question step by step", "Give me a hint", "What concept is this testing?"];
const PROMPTS_AFTER = ["Explain the correct answer", SIMILAR_QUESTION_PROMPT, "Explain each option", "Why are the other options wrong?", "Explain this question step by step", "Give me a hint"];
const PROMPTS_GENERAL = ["What's my weakest topic?", "What's my predicted NEET score?", "What's my leaderboard rank?", "How can I improve my weak areas?"];

export function chatPrompts({ general = false, hasAnswered = false } = {}) {
  if (general) return PROMPTS_GENERAL;
  return hasAnswered ? PROMPTS_AFTER : PROMPTS_BEFORE;
}

/**
 * AI chat reply (plain text, sometimes light markdown) → readable HTML:
 * paragraphs, line breaks, "Step N:" on their own bold lines, **bold**,
 * bullet/numbered lists, highlighted "key takeaway". LaTeX is left as-is.
 */
export function formatAiReply(text) {
  if (!text) return "";
  // Already HTML? leave it alone.
  if (/<(p|br|ul|ol|li|strong|b|div)\b/i.test(text)) return text;

  let t = String(text).replace(/\r\n/g, "\n").trim();
  // Inline "Step N:" → start a new paragraph (replies often come as one block).
  t = t.replace(/\s+(Step\s+\d+\s*[:.])/g, "\n\n$1");

  const inline = (s) => s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/^(Step\s+\d+\s*[:.])/, "<strong>$1</strong>");

  // Within a block, group consecutive list lines; other lines form paragraphs.
  const renderBlock = (block) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const out = [];
    let para = [];
    let list = null; // { tag, items }
    const flushPara = () => {
      if (!para.length) return;
      const body = para.map(inline).join("<br>");
      out.push(/^(the\s+)?key\s+takeaway/i.test(para[0]) ? `<p class="ai-takeaway">${body}</p>` : `<p>${body}</p>`);
      para = [];
    };
    const flushList = () => {
      if (!list) return;
      out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.tag}>`);
      list = null;
    };
    for (const l of lines) {
      const bullet = l.match(/^[-•*]\s+(.*)$/);
      const numbered = l.match(/^\d+[.)]\s+(.*)$/);
      if (bullet || numbered) {
        const tag = bullet ? "ul" : "ol";
        flushPara();
        if (list && list.tag !== tag) flushList();
        if (!list) list = { tag, items: [] };
        list.items.push((bullet || numbered)[1]);
      } else {
        flushList();
        para.push(l);
      }
    }
    flushPara();
    flushList();
    return out.join("");
  };

  return t.split(/\n{2,}/).map(renderBlock).join("");
}
