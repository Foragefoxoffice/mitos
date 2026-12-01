// Who gets premium access. Same rule as the mobile app's SubscriptionContext:
// PREMIUM, or TRIALED with a trial end date still in the future. An expired
// (or unknown-end) trial is NOT premium — before this the web treated every
// TRIALED user as premium forever.
export function computeAccess(status, trialEndsAt, now = new Date()) {
  const end = trialEndsAt instanceof Date ? trialEndsAt : trialEndsAt ? new Date(trialEndsAt) : null;
  const validEnd = end && !Number.isNaN(end.getTime()) ? end : null;
  const isTrialed = status === "TRIALED";
  const isTrialActive = isTrialed && !!validEnd && validEnd > now;
  const isTrialExpired = isTrialed && !!validEnd && validEnd <= now;
  return {
    isPremium: status === "PREMIUM" || isTrialActive,
    isTrialActive,
    isTrialExpired,
  };
}

// Same rule for code that only has the stored user object (menu.jsx).
export function accessFromUser(user, now = new Date()) {
  const status = user?.status ? String(user.status).toUpperCase() : "REGISTERED";
  return computeAccess(status === "TRIAL" ? "TRIALED" : status, user?.trialEndsAt ?? null, now);
}
