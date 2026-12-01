import { useState } from "react";
import { FiGift } from "react-icons/fi";
import PremiumPopup from "../PremiumPopup";
import { useTrialOffer } from "./useTrialOffer";

// Home: free-trial invite for students who can still start one.
export default function TrialBanner({ className = "" }) {
  const offer = useTrialOffer();
  const [open, setOpen] = useState(false);
  if (!offer.eligible || offer.started) return open ? <PremiumPopup onClose={() => setOpen(false)} /> : null;
  return (
    <>
      <div className={`rounded-xl border border-primary/30 bg-primary-soft p-5 flex flex-wrap items-center gap-4 ${className}`}>
        <span className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center text-2xl shrink-0"><FiGift /></span>
        <div className="flex-1 min-w-[180px]">
          <p className="font-bold text-ink">Try Premium free for {offer.days} days</p>
          <p className="text-sm text-ink-muted">No payment details required. Full access to every feature.</p>
        </div>
        <button type="button" onClick={() => setOpen(true)}
          className="ml-auto rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold px-5 py-2.5">
          Start free trial
        </button>
      </div>
      {open && <PremiumPopup onClose={() => setOpen(false)} />}
    </>
  );
}
