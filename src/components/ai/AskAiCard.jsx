import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HiSparkles } from "react-icons/hi2";
import AiChatPanel from "./AiChatPanel";

// Home screen card — opens the student's general Mitos AI chat (no question).
export default function AskAiCard({ className = "" }) {
  const [open, setOpen] = useState(false);
  // Menu "Ask Mitos AI" links to /user/dashboard?ai=1 → open the chat here.
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (params.get("ai") === "1") {
      setOpen(true);
      const next = new URLSearchParams(params);
      next.delete("ai");
      setParams(next, { replace: true });
    }
  }, [params, setParams]);
  const loggedIn = (() => { try { return !!localStorage.getItem("token"); } catch { return false; } })();
  if (!loggedIn) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className={`w-full text-left rounded-xl bg-surface border border-line shadow-sm p-5 flex items-center gap-4 hover:shadow-md hover:border-primary/40 transition ${className}`}>
        <span className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary-muted text-white flex items-center justify-center text-xl shrink-0">
          <HiSparkles />
        </span>
        <span className="min-w-0">
          <span className="block font-bold text-ink">Ask Mitos AI</span>
          <span className="block text-sm text-ink-muted">Your weakest topic, predicted score, how to improve — just ask.</span>
        </span>
        <span className="ml-auto shrink-0 rounded-xl bg-primary text-white text-sm font-semibold px-4 py-2">Chat</span>
      </button>
      <AiChatPanel open={open} onClose={() => setOpen(false)} question={null} sourceType="mock" />
    </>
  );
}
