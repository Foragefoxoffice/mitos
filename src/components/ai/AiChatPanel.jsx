import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { createPortal } from "react-dom";
import { FiX, FiSend, FiLock, FiChevronDown } from "react-icons/fi";
import { HiSparkles } from "react-icons/hi2";
import { Button } from "../ui";
import MathHtml from "./MathHtml";
import AiDisclaimer from "./AiDisclaimer";
import { sendChatMessage, fetchChatHistory, fetchChatQuota, fetchAppSettings } from "../../utils/api";
import { chatPrompts, formatAiReply } from "../../utils/ai";

// "Ask Mitos AI" — right-side panel (full screen on phones).
// question: the question in view (null = the student's general chat).
export default function AiChatPanel({ open, onClose, question = null, hasAnswered = false, sourceType = "mock", initialPrompt = null }) {
  const questionId = question?.id || 0;
  const general = !question;
  const [messages, setMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [locked, setLocked] = useState(null); // lock message when not premium
  const [upgradeMessage, setUpgradeMessage] = useState("Upgrade to Premium to chat with Mitos AI.");
  const [quota, setQuota] = useState(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false); // no double send = no double credit charge
  const [notice, setNotice] = useState(null); // { kind: "cap" | "trial" | "error", text }
  const [showQuestion, setShowQuestion] = useState(false);
  const listRef = useRef(null);
  const initialSent = useRef(false);

  const scrollToEnd = () => setTimeout(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }), 50);
  const loadQuota = () => fetchChatQuota().then(setQuota).catch(() => {});

  // Load history + quota each time the panel opens for a question.
  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setLoadingHistory(true);
    setLocked(null);
    setNotice(null);
    initialSent.current = false;
    fetchChatHistory(questionId, sourceType)
      .then((d) => { if (!cancelled) { setMessages(d?.messages || []); scrollToEnd(); } })
      .catch((e) => {
        if (cancelled) return;
        setMessages([]);
        if (e?.response?.status === 403) setLocked(e.response?.data?.message || "Mitos AI is available to premium members.");
      })
      .finally(() => { if (!cancelled) setLoadingHistory(false); });
    loadQuota();
    fetchAppSettings().then((s) => { if (!cancelled && s?.ai_chat_upgrade_message) setUpgradeMessage(s.ai_chat_upgrade_message); }).catch(() => {});
    return () => { cancelled = true; };
  }, [open, questionId, sourceType]);

  // Esc closes; phones: lock the page behind.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    const small = window.matchMedia("(max-width: 767px)").matches;
    const prev = document.body.style.overflow;
    if (small) document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  const send = useCallback(async (override) => {
    const text = (typeof override === "string" ? override : input).trim();
    if (!text || sendingRef.current || locked) return;
    sendingRef.current = true;
    setSending(true);
    setInput("");
    setNotice(null);
    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: "user", content: text }]);
    scrollToEnd();
    try {
      const r = await sendChatMessage(questionId, text, !!hasAnswered, sourceType);
      setMessages((m) => [...m, { id: `a-${Date.now()}`, role: "assistant", content: r?.reply || "" }]);
      loadQuota();
    } catch (e) {
      const status = e?.response?.status;
      if (status === 429) {
        setNotice(quota?.resets === "never"
          ? { kind: "trial", text: "You've used all your free trial AI credits." }
          : { kind: "cap", text: e.response?.data?.message || "You've reached today's chat limit — try again tomorrow." });
      } else if (status === 403) {
        setLocked(e.response?.data?.message || "Mitos AI is available to premium members.");
      } else {
        setNotice({ kind: "error", text: "Something went wrong. Please try again in a moment." }); // never the raw provider error
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
      scrollToEnd();
    }
  }, [input, locked, questionId, hasAnswered, sourceType, quota]);

  // "Give me a similar question" etc. — sent once, after history has loaded.
  useEffect(() => {
    if (!open || !initialPrompt || initialSent.current || loadingHistory || locked) return;
    initialSent.current = true;
    send(initialPrompt);
  }, [open, initialPrompt, loadingHistory, locked, send]);

  if (!open) return null;
  const prompts = chatPrompts({ general, hasAnswered });
  const showQuota = quota && quota.resets !== "never" && quota.limit != null;

  // Portal to <body> (see ui/Modal) so animated parents can't trap the panel.
  return createPortal(
    <>
      <div className="fixed inset-0 bg-black/20 z-[60] md:bg-transparent md:pointer-events-none" onClick={onClose} aria-hidden="true" />
      <aside role="dialog" aria-label="Ask Mitos AI"
        className="fixed inset-y-0 right-0 z-[61] w-full md:w-[420px] bg-surface border-l border-line shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-line">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary-muted text-white flex items-center justify-center"><HiSparkles /></span>
            <div className="min-w-0">
              <p className="font-bold text-ink leading-tight">Mitos AI</p>
              <p className="text-xs text-ink-muted truncate">{general ? "Ask about your preparation" : "Ask about this question"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {showQuota && <span className="text-xs font-semibold bg-primary-soft text-primary rounded-full px-2 py-0.5">{quota.used}/{quota.limit} today</span>}
            <button type="button" onClick={onClose} aria-label="Close" className="w-8 h-8 rounded-full hover:bg-primary-soft text-ink-muted flex items-center justify-center"><FiX /></button>
          </div>
        </div>

        {/* Question context */}
        {question && (
          <div className="border-b border-line bg-page">
            <button type="button" onClick={() => setShowQuestion((v) => !v)} aria-expanded={showQuestion}
              className="w-full flex items-center justify-between px-4 py-2 text-xs font-semibold text-ink-muted">
              Question {hasAnswered && question.correctOption ? `· correct answer ${question.correctOption}` : ""}
              <FiChevronDown className={showQuestion ? "rotate-180" : ""} />
            </button>
            {showQuestion && <div className="px-4 pb-3 max-h-40 overflow-y-auto text-sm"><MathHtml html={question.question} /></div>}
          </div>
        )}

        {/* Messages */}
        <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-4 space-y-3">
          {locked ? (
            <div className="text-center rounded-xl border border-line bg-page p-6">
              <FiLock className="mx-auto text-3xl text-primary mb-2" />
              <p className="font-bold text-ink">Premium feature</p>
              <p className="text-sm text-ink-muted mt-1">{locked}</p>
              <p className="text-sm text-ink-muted mt-1">{upgradeMessage}</p>
              <Link to="/plans" className="inline-flex mt-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold px-5 py-2.5">Upgrade</Link>
            </div>
          ) : loadingHistory ? (
            <p className="text-sm text-ink-muted text-center py-6">Loading chat…</p>
          ) : messages.length === 0 ? (
            <div className="text-center py-4">
              <HiSparkles className="mx-auto text-3xl text-primary mb-2" />
              <p className="font-semibold text-ink">How can I help?</p>
              <p className="text-sm text-ink-muted">Pick a prompt below or type your own.</p>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`rounded-2xl px-3.5 py-2.5 text-sm ${
                  m.role === "user" ? "max-w-[85%] bg-primary text-white rounded-br-sm" : "w-full bg-page border border-line text-ink rounded-bl-sm"
                }`}>
                  {m.role === "user"
                    ? <p className="whitespace-pre-wrap text-white">{m.content}</p>
                    : <MathHtml html={formatAiReply(m.content)} className="ai-reply" />}
                </div>
              </div>
            ))
          )}
          {sending && (
            <div className="flex justify-start" aria-label="Mitos AI is typing">
              <div className="bg-page border border-line rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1">
                {[0, 1, 2].map((i) => <span key={i} className="w-2 h-2 rounded-full bg-primary-muted animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
              </div>
            </div>
          )}
          {notice && (
            <div className={`rounded-xl p-3 text-sm ${notice.kind === "error" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`} role="alert">
              {notice.text}
              {notice.kind === "trial" && <Link to="/plans" className="block mt-2 font-semibold text-primary underline">Subscribe to keep chatting</Link>}
            </div>
          )}
        </div>

        {/* Prompts + input */}
        {!locked && (
          <div className="border-t border-line px-4 pt-3 pb-4 space-y-2.5">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {prompts.map((p) => (
                <button key={p} type="button" disabled={sending || loadingHistory} onClick={() => send(p)}
                  className="shrink-0 text-xs font-semibold text-primary bg-primary-soft hover:bg-white border border-transparent hover:border-line rounded-full px-3 py-1.5 disabled:opacity-50">
                  {p}
                </button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2">
              <label htmlFor="ai-chat-input" className="sr-only">Message Mitos AI</label>
              <textarea id="ai-chat-input" rows={1} value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                placeholder="Ask anything…" maxLength={1000}
                className="flex-1 resize-none max-h-32 px-3 py-2.5 rounded-xl border border-line bg-surface text-ink text-sm focus:outline-none focus:ring-2 focus:ring-primary/40" />
              <Button type="submit" aria-label="Send" disabled={!input.trim() || sending} className="!px-3"><FiSend /></Button>
            </form>
            <AiDisclaimer />
          </div>
        )}
      </aside>
    </>,
    document.body
  );
}
