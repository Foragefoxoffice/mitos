import { Link, useNavigate } from "react-router-dom";
import { useTrialOffer } from "./trial/useTrialOffer";
import TrialOfferContent from "./trial/TrialOfferContent";
import { FiLock, FiCheck } from "react-icons/fi";
import { getUserRole } from "../utils/auth";
import { Modal, Button } from "./ui";

// "Unlock" popup for guests (login) and logged-in non-premium users (plans).
// Same copy and destinations as before; now on the shared Modal + brand style.
const BENEFITS = [
  "Unlimited Practice Questions by Topic & Chapter",
  "Mock Tests & Time-Based Challenges",
  "Instant Results, Accuracy Reports & Leaderboards",
  "Track Progress, Master Mistakes & Improve",
];

export default function PremiumPopup({ onClose, timeExpired = false }) {
  const userRole = getUserRole();
  const token = (() => { try { return localStorage.getItem("token"); } catch { return null; } })();
  const isLoggedIn = !(userRole === "guest" || !token);
  const offer = useTrialOffer();
  const navigate = useNavigate();

  const title = timeExpired ? "Time's up ⏳" : isLoggedIn ? "Unlock Premium" : "Unlock this feature";
  const message = timeExpired
    ? "Your guest access has expired. Login to continue learning with these benefits:"
    : isLoggedIn
      ? "You need a Premium plan to access this content. Upgrade now to unlock:"
      : "You're just one step away from leveling up your learning! Unlock these student features:";

  const cta = isLoggedIn
    ? { to: "/plans", label: "Upgrade to Premium" }
    : { to: "/login", label: timeExpired ? "Login to Continue" : "Start Practicing Now" };

  // Never had a trial → offer it first (same as the app's PremiumModal).
  if (isLoggedIn && !timeExpired && offer.eligible) {
    return (
      <Modal open onClose={onClose} size="sm" showClose>
        <TrialOfferContent offer={offer} onClose={onClose} onPlans={() => { onClose?.(); navigate("/plans"); }} />
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose} size="sm" showClose>
      <div className="text-center">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-primary-soft flex items-center justify-center">
          <FiLock className="text-primary text-2xl" />
        </div>
        <h2 className="text-2xl font-bold text-ink mb-2">{title}</h2>
        <p className="text-sm text-ink-muted mb-4">{message}</p>
      </div>
      <ul className="space-y-2 mb-6">
        {BENEFITS.map((b) => (
          <li key={b} className="flex items-start gap-2 text-sm text-ink">
            <FiCheck className="text-green-600 mt-0.5 shrink-0" />
            <span>{b}</span>
          </li>
        ))}
      </ul>
      <Link
        to={cta.to}
        onClick={onClose}
        className="flex items-center justify-center w-full rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold py-3 transition-colors"
      >
        {cta.label}
      </Link>
      <Button variant="ghost" fullWidth className="mt-2" onClick={onClose}>
        I&apos;ll explore more first
      </Button>
    </Modal>
  );
}
