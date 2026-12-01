import { FiAward, FiClock, FiAlertCircle } from "react-icons/fi";
import { useSubscription } from "../../../contexts/SubscriptionContext";
import TrialBanner from "../../../components/trial/TrialBanner";

const fmt = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");

/** Current plan for a logged-in student on /plans (app parity). Returns the
 *  state so the page can hide pricing for active Premium. */
export function usePlanState() {
  const sub = useSubscription() || {};
  const loggedIn = (() => { try { return !!localStorage.getItem("token"); } catch { return false; } })();
  if (!loggedIn) return { state: "guest" };
  const status = String(sub.subscriptionStatus || "").toUpperCase();
  const days = sub.getDaysRemaining ? sub.getDaysRemaining() : 0;
  if (status === "PREMIUM" && days > 0) return { state: "premium", days, until: sub.premiumExpiry };
  if (status === "TRIALED" && days > 0) return { state: "trial", days, until: sub.trialEndsAt };
  if (status === "PREMIUM" || (status === "TRIALED" && sub.trialEndsAt)) {
    return { state: "expired", until: status === "PREMIUM" ? sub.premiumExpiry : sub.trialEndsAt, wasTrial: status === "TRIALED" };
  }
  return { state: "free" };
}

export default function PlanStatusBanner({ plan }) {
  if (plan.state === "guest") return null;
  if (plan.state === "free") return <TrialBanner className="mt-8" />;
  const cfg = {
    premium: { icon: <FiAward />, tone: "bg-green-50 border-green-200 text-green-800", title: "You're on Premium", sub: `Valid until ${fmt(plan.until)} · ${plan.days} day${plan.days === 1 ? "" : "s"} left` },
    trial: { icon: <FiClock />, tone: "bg-primary-soft border-primary/30 text-primary", title: `Free trial · ${plan.days} day${plan.days === 1 ? "" : "s"} left`, sub: `Ends ${fmt(plan.until)}. Pick a plan to keep full access.` },
    expired: { icon: <FiAlertCircle />, tone: "bg-amber-50 border-amber-200 text-amber-800", title: plan.wasTrial ? "Your free trial has ended" : "Your Premium has expired", sub: `Ended ${fmt(plan.until)}. Choose a plan below to continue.` },
  }[plan.state];
  return (
    <div className={`mt-8 rounded-2xl border px-5 py-4 flex items-center gap-3 ${cfg.tone}`}>
      <span className="text-2xl shrink-0">{cfg.icon}</span>
      <div>
        <p className="font-bold">{cfg.title}</p>
        <p className="text-sm opacity-90">{cfg.sub}</p>
      </div>
    </div>
  );
}
