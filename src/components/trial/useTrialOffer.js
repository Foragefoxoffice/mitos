import { useEffect, useState } from "react";
import { useSubscription } from "../../contexts/SubscriptionContext";
import { fetchAppSettings } from "../../utils/api";

// Free trial, same rule as the app: logged-in REGISTERED students who have
// never had a trial (no trialEndsAt). Copy/days come from /settings
// (trial_days, trial_modal JSON) like the app's PremiumModal.
export const DEFAULT_TRIAL = {
  title: "🎁 Start Your Free Trial",
  boldLine: "No payment details required.",
  subLine: "Get {days} days of Full Premium Access for free!",
  buttonText: "Start Free Trial",
  features: [
    "Mark Booster to improve weak chapters and weak concepts",
    "Personalized weekly and monthly performance analytics",
    "42000+ NCERT line by line questions and 35 year PYQs",
    "Unlimited custom chapter tests and Full NEET tests",
    "10+ question types for every NCERT line",
    "Full access to Test Series",
    "Error Book — track and revise your mistakes",
  ],
};

let settingsCache = null;

export function useTrialOffer() {
  const { subscriptionStatus, trialEndsAt, userData, activateTrial } = useSubscription() || {};
  const loggedIn = (() => { try { return !!localStorage.getItem("token"); } catch { return false; } })();
  const status = String(subscriptionStatus || "").toUpperCase();
  const eligible = loggedIn && status === "REGISTERED" && !trialEndsAt && !userData?.trialEndsAt && !userData?.hasUsedTrial;

  const [days, setDays] = useState(10);
  const [copy, setCopy] = useState(DEFAULT_TRIAL);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!eligible) return;
    (settingsCache ||= fetchAppSettings().catch(() => null)).then((s) => {
      if (!s) return;
      const d = Number(s.trial_days);
      if (d > 0) setDays(d);
      try {
        if (s.trial_modal) {
          const m = JSON.parse(s.trial_modal);
          setCopy({
            ...DEFAULT_TRIAL, ...m,
            features: Array.isArray(m.features) ? m.features.map((f) => (typeof f === "string" ? f : f.text)).filter(Boolean) : DEFAULT_TRIAL.features,
          });
        }
      } catch { /* bad JSON → defaults */ }
    });
  }, [eligible]);

  const start = async () => {
    if (starting) return false;
    setStarting(true);
    setError(null);
    try {
      await activateTrial();
      setStarted(true);
      return true;
    } catch (e) {
      setError(e?.response?.data?.message || "Couldn't start your trial. Please try again.");
      return false;
    } finally {
      setStarting(false);
    }
  };

  return { eligible: eligible || started, started, days, copy, subLine: copy.subLine.replace("{days}", days), start, starting, error };
}
