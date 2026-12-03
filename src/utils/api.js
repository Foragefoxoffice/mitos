// src/utils/api.js
import axios from "axios";
import { getDeviceId, getDeviceLabel } from "./device";
import {
  REVOKED_MESSAGE,
  isSessionRevoked,
  isAuthFailure,
  shouldRetry,
  retryDelay,
  setLogoutReason,
  isNonAuthForbidden,
} from "./session";
import { setUserRole } from "./auth";

/** =======================
 *  AXIOS INSTANCE + CONFIG
 *  ======================= */
const API = axios.create({
  baseURL: "https://mitoslearning.in/api",
  timeout: 15000,
});
const REFRESH_URL = "/auth/refresh-token";

/** =======================
 *  STORAGE HELPERS (safe)
 *  ======================= */
const storage = {
  get accessToken() {
    try { return localStorage.getItem("token"); }
    catch { return null; }
  },
  set accessToken(v) {
    try { v ? localStorage.setItem("token", v) : localStorage.removeItem("token"); }
    catch { }
  },

  get refreshToken() {
    try { return localStorage.getItem("refreshToken"); }
    catch { return null; }
  },
  set refreshToken(v) {
    try { v ? localStorage.setItem("refreshToken", v) : localStorage.removeItem("refreshToken"); }
    catch { }
  },

  get userId() {
    try { return localStorage.getItem("userId"); }
    catch { return null; }
  },
  set userId(v) {
    try { v ? localStorage.setItem("userId", v) : localStorage.removeItem("userId"); }
    catch { }
  },

  get role() {
    try { return localStorage.getItem("role"); }
    catch { return null; }
  },
  set role(v) {
    try { v ? localStorage.setItem("role", v) : localStorage.removeItem("role"); }
    catch { }
  },

  get user() {
    try { return JSON.parse(localStorage.getItem("user")); }
    catch { return null; }
  },
  set user(v) {
    try { v ? localStorage.setItem("user", JSON.stringify(v)) : localStorage.removeItem("user"); }
    catch { }
  },
};

function setAuthHeader(token) {
  if (token) API.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete API.defaults.headers.common.Authorization;
}

/** =======================
 *  JWT HELPERS
 *  ======================= */
function parseJwt(token) {
  try {
    const base64 = token.split(".")[1]?.replace(/-/g, "+").replace(/_/g, "/") || "";
    return JSON.parse(decodeURIComponent(escape(atob(base64))));
  } catch {
    return null;
  }
}
function isExpired(token) {
  const p = parseJwt(token);
  if (!p?.exp) return true;
  return Date.now() >= p.exp * 1000;
}

/** =======================
 *  PROACTIVE REFRESH TIMER
 *  ======================= */
let refreshTimer = null;
function clearRefreshTimer() {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
}
function scheduleProactiveRefresh(accessToken) {
  clearRefreshTimer();
  const payload = parseJwt(accessToken);
  if (!payload?.exp) return;

  const delay = Math.max(payload.exp * 1000 - Date.now() - 60_000, 1000);

  refreshTimer = setTimeout(() => {
    // refreshAccessToken decides itself whether a failure means logout.
    refreshAccessToken().catch(() => { });
  }, delay);
}

/** =======================
 *  PUBLIC TOKEN APIS
 *  ======================= */
export function setTokens(accessToken, refreshToken, extra = {}) {
  storage.accessToken = accessToken || null;
  storage.refreshToken = refreshToken || null;

  if (extra.userId !== undefined) storage.userId = extra.userId;
  if (extra.role !== undefined) storage.role = extra.role;
  if (extra.user !== undefined) storage.user = extra.user;

  setAuthHeader(accessToken);
  if (accessToken) scheduleProactiveRefresh(accessToken);
}

// The ONE logout used everywhere (settings, menu, refresh failure, revoke).
// `reason` is shown once on /login (e.g. "used on another device").
export function logout({ reason } = {}) {
  clearRefreshTimer();
  storage.accessToken = null;
  storage.refreshToken = null;
  storage.userId = null;
  storage.role = null;
  storage.user = null;
  try { localStorage.removeItem("subscriptionStatus"); } catch { }
  setAuthHeader(null);
  setLogoutReason(reason);

  // Already on /login: reloading it again can only loop.
  try { if (window.location.pathname !== "/login") window.location.assign("/login"); } catch { }
}

/** =======================
 *  REFRESH TOKEN (single-flight)
 *  ======================= */
let refreshing = null;

async function callRefresh() {
  const rt = storage.refreshToken;
  if (!rt) throw new Error("No refresh token");

  const res = await axios.post(`${API.defaults.baseURL}${REFRESH_URL}`, { refreshToken: rt });

  const newAT = res?.data?.accessToken;
  const newRT = res?.data?.refreshToken || rt;

  if (!newAT) throw new Error("Refresh failed: no accessToken in response");

  setTokens(newAT, newRT);
  return newAT;
}

function refreshAccessToken() {
  if (!refreshing) {
    refreshing = callRefresh()
      .catch((e) => {
        // Log out only when the server rejected the login (401/403) or there
        // is nothing to refresh with. A network failure keeps the session.
        if (isSessionRevoked(e)) logout({ reason: REVOKED_MESSAGE });
        else if (isAuthFailure(e) || !storage.refreshToken) logout();
        throw e;
      })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

/** =======================
 *  INTERCEPTORS
 *  ======================= */
API.interceptors.request.use(
  (config) => {
    const t = storage.accessToken;
    if (t) config.headers.Authorization = `Bearer ${t}`;
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { config, response } = error;

    if (!response) {
      // Network error / timeout: retry idempotent GETs (1s, then 2s).
      const attempt = config?.__retryCount || 0;
      if (config && shouldRetry(config, error, attempt)) {
        config.__retryCount = attempt + 1;
        await new Promise((r) => setTimeout(r, retryDelay(attempt)));
        return API(config);
      }
      return Promise.reject(error);
    }
    if (config.__isRetry) return Promise.reject(error);

    // Another device took over this account — no point refreshing.
    if (isSessionRevoked(error)) {
      logout({ reason: REVOKED_MESSAGE });
      return Promise.reject(error);
    }

    // Locked test / deleted account (403 with a code) isn't an expired
    // session — pass it to the page instead of attempting a refresh.
    if (isNonAuthForbidden(error)) return Promise.reject(error);

    if (response.status === 401 || response.status === 403) {
      try {
        const newToken = await refreshAccessToken();
        config.__isRetry = true;
        config.headers.Authorization = `Bearer ${newToken}`;
        return API(config);
      } catch (e) {
        return Promise.reject(e);
      }
    }

    return Promise.reject(error);
  }
);

/** =======================
 *  LOAD AUTH ON BOOT
 *  ======================= */
export async function ensureAuthOnLoad() {
  // Guest default (moved from the old contexts/useAuth.jsx hook).
  if (!storage.role) setUserRole("guest");

  const at = storage.accessToken;
  const rt = storage.refreshToken;

  if (at) setAuthHeader(at);

  if (!at && rt) {
    try { await refreshAccessToken(); } catch { }
    return;
  }

  if (at && isExpired(at)) {
    if (rt) {
      try { await refreshAccessToken(); } catch { }
    } else {
      logout();
    }
  } else if (at) {
    scheduleProactiveRefresh(at);
  }
}

/* ======================================================
   ✅ PHONE NORMALIZER (null-safe)
====================================================== */
function normalizePhone(phoneNumber) {
  if (!phoneNumber) return "";
  phoneNumber = String(phoneNumber).replace(/\s+/g, "");
  if (!phoneNumber.startsWith("+")) phoneNumber = "+91" + phoneNumber;
  return phoneNumber;
}

/* ======================================================
   ✅ WHATSAPP OTP (phoneNumber + login/register)
====================================================== */
export const sendWhatsappOtp = async (phoneNumber) => {
  phoneNumber = normalizePhone(phoneNumber);
  const { data } = await API.post("/auth/whatsapp/send-otp", { phoneNumber });
  return data;
};

export const verifyWhatsappOtp = async (
  phoneNumber,
  otp,
  registrationFields = null,
  { force = false } = {}
) => {
  phoneNumber = normalizePhone(phoneNumber);

  const payload = {
    phoneNumber,
    otp,
    ...(registrationFields || {}), // { name, email, className } for new users
    // Single-device login: force=true only after the user confirms
    // "Log out that device" in the 409 ALREADY_LOGGED_IN modal.
    deviceId: getDeviceId(),
    deviceLabel: getDeviceLabel(),
    force,
  };

  const { data } = await API.post("/auth/whatsapp/verify-otp", payload);

  // If backend says user must register, just bubble this up (no tokens yet)
  if (data?.requiresRegistration) return data;

  // Otherwise we got tokens → log the user in
  setTokens(data.accessToken, data.refreshToken, {
    userId: data?.user?.id,
    role: data?.role,
    user: data?.user,
  });

  return data;
};

/* ======================================================
   ✅ EMAIL OTP (email + login/register)
====================================================== */
export const sendEmailOtp = async (email) => {
  const { data } = await API.post("/auth/email/send-otp", { email });
  return data;
};

export const verifyEmailOtp = async (email, otp, registrationFields = null, { force = false } = {}) => {
  const payload = {
    email,
    otp,
    ...(registrationFields || {}), // { name, phoneNumber, className }
    deviceId: getDeviceId(),
    deviceLabel: getDeviceLabel(),
    force,
  };

  const { data } = await API.post("/auth/email/verify-otp", payload);

  if (data?.requiresRegistration) return data;

  setTokens(data.accessToken, data.refreshToken, {
    userId: data?.user?.id,
    role: data?.role,
    user: data?.user,
  });

  return data;
};

/* ======================================================
   ✅ SIMPLE LOGIN CHECK
====================================================== */
export const isLoggedIn = () => !!storage.accessToken;
export const getCurrentUser = () => storage.user;

/* ======================================================
   📚 SUBJECTS / PORTIONS
====================================================== */
export const fetchSubjects = async () => (await API.get("/subjects")).data;
export const fetchPortions = async () => (await API.get("/portions")).data;
export const fetchSubjectsByPortions = async (portionId) =>
  (await API.get(`/subjects/subject/${portionId}`)).data;

/* ======================================================
   📘 CHAPTERS / TOPICS
====================================================== */
export const fetchChaptersBySubject = async (subjectId) =>
  (await API.get(`/chapters/chapter/${subjectId}`)).data;

export const fetchChapter = async (chapterId) =>
  (await API.get(`/chapters/chapter/${chapterId}`)).data;

export const fetchChapterTopics = async (chapterId) =>
  (await API.get(`/topics/chapter/${chapterId}`)).data;

export const fetchTopicsWithPDF = (chapterId) =>
  API.get(`/pdf/chapters/${chapterId}/topics-with-topic-pdfs`);

export const fetchTopics = (chapterId) =>
  API.get(`/topics/topic/${chapterId}`);

export const fetchQuestionType = () => API.get("/question-types");

/* ======================================================
   ❓ QUESTIONS
====================================================== */
export const fetchQuestionBychapter = (chapterId) =>
  API.get(`/questions/chapter/${chapterId}`);

export const fetchQuestionByTopic = (topicId) =>
  API.get(`/questions/topic/${topicId}`);

export const fetchQuestionByType = (typeId) =>
  API.get(`/questions/topic/${typeId}`);

export const fetchQuestion = (topicId) =>
  API.get(`/questions?topicId=${topicId}`);

export const fetchQuestions = (topics) => {
  const topicIds = topics.join(",");
  return API.get(`/questions/topics?topicIds=${topicIds}`);
};

export const fetchQuestionsByTypes = (selectedTypes, chapterId) => {
  const typeIds = selectedTypes.join(",");
  return API.get(`/questions/questiontype?questionTypeIds=${typeIds}&chapterId=${chapterId}`);
};

export const getQuestionsBySubjectAndQuestionId = (subjectId, typeIds) =>
  API.get(`/questions/by-subject-and-id?subjectId=${subjectId}&questiontypeId=${typeIds}`);

export const getQuestionsBySubjectAndChapterId = (subjectId, chapterId) =>
  API.get(`/questions/by-subject-and-chapter-id?subjectId=${subjectId}&chapterId=${chapterId}`);

/* ======================================================
   🧪 FULL TEST / CUSTOM TEST
====================================================== */
export const fetchFullTestQuestion = () => API.get(`/questions/fulltest`);
export const fetchFullTestByPortion = (portionId) =>
  API.get(`/questions/portion/${portionId}`);
export const fetchFullTestBySubject = (portionId, subjectId) =>
  API.get(`/questions/portion/${portionId}/subject/${subjectId}`);
export const fetchFullTestByChapter = (portionId, subjectId, chapterId) =>
  API.get(`/questions/portion/${portionId}/subject/${subjectId}/chapter/${chapterId}`);

export const fetchCustomTestQuestions = async (portionId, chapterIds, questionLimit) => {
  const { data } = await API.post("/questions/custom", {
    portionId,
    chapterIds,
    questionLimit,
  });
  return data;
};

/* ======================================================
   🏆 RESULTS / LEADERBOARD
====================================================== */
export const fetchResultByUser = (userId) => API.get(`/tests/${userId}`);

// Returns { entries, totalUsers }; userId makes the server append your own
// entry (with real rank) when you're outside the top list.
export const fetchLeaderBoard = async (userId) =>
  (await API.get(`/tests/leaders`, { params: userId ? { userId } : undefined })).data;

/* ======================================================
   ⭐ FAVORITES
====================================================== */
export const checkFavoriteStatus = async (userId) =>
  (await API.get(`/fav-questions/${userId}`)).data;

export const addFavoriteQuestion = async (userId, questionId) =>
  (await API.post("/fav-questions", {
    userId: parseInt(userId, 10),
    questionId,
  })).data;

export const removeFavoriteQuestion = async (userId, questionId) =>
  (await API.delete("/fav-questions", {
    data: { userId: parseInt(userId, 10), questionId },
  })).data;

/* ======================================================
   🚨 WRONG QUESTION REPORTS
====================================================== */
// sourceType: "test-series" for test-series questions (backend default "mock")
export const reportWrongQuestion = async (questionId, reason, sourceType) =>
  (await API.post("/wrong-reports", { questionId, reason, ...(sourceType ? { sourceType } : {}) })).data;

export const getAllWrongQuestionReports = async () =>
  (await API.get("/wrong-reports")).data;

export const updateWrongQuestionReportStatus = async (id, status) =>
  (await API.patch(`/wrong-reports/${id}`, { status })).data;

/* ======================================================
   📄 PDF MATERIALS
====================================================== */
export const fetchTopicPdfs = async (topicId) =>
  (await API.get(`/pdf/topic/${topicId}`)).data;

/* ======================================================
   🎁 FREE MATERIALS
====================================================== */
export const fetchFreeMaterialsBySubject = async (subjectId) =>
  (await API.get(`/freematerials/subject/${subjectId}`)).data;

export const fetchFreeMaterialsByChapter = async (chapterId) =>
  (await API.get(`/freematerials/chapter/${chapterId}`)).data;

/* ======================================================
   🔔 NOTIFICATION APIs
====================================================== */
export const saveFcmToken = async (fcmToken) =>
  (await API.post("/users/save-fcm-token", { fcmToken })).data;

export const fetchMyNotifications = async () =>
  (await API.get("/notifications/my")).data;

export const sendAdminNotification = async ({ title, message, sendToAll, userId }) =>
  (await API.post("/notifications/send", {
    title,
    message,
    sendToAll,
    userId,
  })).data;

export const markNotificationRead = async (id) =>
  (await API.patch(`/notifications/${id}/read`)).data;

export const markAllNotificationsRead = async () =>
  (await API.patch("/notifications/read-all")).data;

/* ======================================================
   💳 SUBSCRIPTION + PAYMENT
====================================================== */
export const startFreeTrial = async () =>
  (await API.post("/subscription/start-trial")).data;

export const validateSubscription = async () => {
  try {
    const { data } = await API.get("/subscription/validate");
    return data;
  } catch (error) {
    if (error.response?.status === 404) {
      return { status: "REGISTERED", premiumExpiry: null, trialEndsAt: null };
    }
    throw error;
  }
};

// Real, admin-managed plan prices — same endpoint the mobile app already
// uses, filtered to the WEB platform's prices. Replaces the hardcoded
// NEET_PLANS.*.price constants that had gone stale against what admins
// actually configure, and were the direct cause of a real pricing bug
// (2026-09-06): customers were charged an outdated price with no admin
// visibility or control. Every checkout must use the priceId this
// returns — the backend now rejects order creation without one.
export const fetchSubscriptionPlans = async () => {
  // No explicit Authorization header: the request interceptor adds it only
  // when a token exists. Hard-coding it sent "Bearer null" for guests → 401 →
  // failed refresh → logout() → reload to /login → infinite reload loop.
  const { data } = await API.get("/subscription/plans", {
    params: { platform: "WEB" },
  });
  return data;
};

// utils/api.js
export const createRazorpayOrder = async (data) => {
  const res = await API.post(
    "/subscription/razorpay/create-order",
    data,
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    }
  );
  return res.data;
};



export const verifyRazorpayPayment = async (payload) => {
  const { data } = await API.post(
    "/subscription/razorpay/verify",
    payload
  );
  return data;
};

export const validateCoupon = async (payload) => {
  const { data } = await API.post("/coupons/validate", payload);
  return data;
};
/* ---------- GOOGLE SUBSCRIPTION ---------- */
export const verifyGoogleSubscription = async ({
  purchaseToken,
  productId,
  packageName,
}) =>
  (await API.post("/subscription/google/verify", {
    purchaseToken,
    productId,
    packageName,
  })).data;

/* ---------- APPLE SUBSCRIPTION ---------- */
export const verifyAppleSubscription = async ({ receiptData, isSandbox }) =>
  (await API.post("/subscription/apple/verify", {
    receiptData,
    isSandbox,
  })).data;

/* ======================================================
   👤 PROFILE
====================================================== */
export const getMe = () => API.get("/users/me");

export default API;

/* ======================================================
   👤 PROFILE / ACCOUNT
====================================================== */
// multipart: name, age, gender, phoneNumber (only when adding one), profile
export const updateMyProfile = async (userId, formData) =>
  // Photos on slow mobile links need longer than the 15s default.
  (await API.put(`/users/update-profile/${userId}`, formData, { timeout: 60000 })).data;

// Permanently delete the logged-in account. 404 = already deleted → success.
export const deleteMyAccount = async () => {
  try {
    await API.delete("/users/me");
  } catch (err) {
    if (err?.response?.status === 404) return;
    // Already deleted (e.g. an earlier tap succeeded): DELETE gets 401 (the
    // session is rotated on delete), refresh answers 403 "Account has been
    // deleted". The account is gone either way.
    if (err?.response?.status === 403 && err?.response?.data?.message === "Account has been deleted") return;
    throw err;
  }
};

/* ======================================================
   📝 FULL / CUSTOM TEST RESULTS
====================================================== */
// Goes through the API client (token refresh, base URL) — the test page used
// to POST to a hard-coded URL with raw fetch.
export const saveTestResult = async (resultData) =>
  // 60s: a slow save that the server completes after 15s would otherwise
  // show Retry and risk a duplicate result.
  (await API.post("/tests", resultData, { timeout: 60000 })).data;

/* ======================================================
   🧪 TEST SERIES (student) — see utils/testSeries.js
====================================================== */
export const fetchTSPackages = async () => (await API.get("/test-series/user/packages")).data;
export const fetchTSTests = async (packageId) => (await API.get(`/test-series/user/packages/${packageId}/tests`)).data;
export const fetchTSDailyChallenge = async () => (await API.get("/test-series/user/daily-challenge/today")).data;
// Bundle is optional — null when not configured / not available.
export const fetchTSBundle = async () => {
  try { return (await API.get("/test-series/bundle/price")).data || null; } catch { return null; }
};
export const fetchTSPlay = async (testId) => (await API.get(`/test-series/user/tests/${testId}/play`)).data;
export const fetchTSResults = async () => (await API.get("/test-series/results")).data;
export const fetchTSRanks = async () => (await API.get("/test-series/results/ranks")).data;
export const fetchTSResult = async (testId) => (await API.get(`/test-series/results/${testId}`)).data;
// 60s: a slow save the server completes after 15s would otherwise show Retry.
export const saveTSResult = async (payload) => (await API.post("/test-series/results", payload, { timeout: 60000 })).data;
export const reattemptTS = async (testId, userAnswers) =>
  (await API.patch(`/test-series/results/${testId}/reattempt`, { userAnswers })).data;
export const fetchTSFavorites = async (userId) => (await API.get(`/fav-ts-questions/${userId}`)).data;
export const addTSFavorite = async (userId, questionId) =>
  (await API.post("/fav-ts-questions", { userId: parseInt(userId, 10), questionId })).data;
export const removeTSFavorite = async (userId, questionId) =>
  (await API.delete("/fav-ts-questions", { data: { userId: parseInt(userId, 10), questionId } })).data;

/* ======================================================
   ✨ AI — dictionary, translation, chat (backend /api/ai/*)
   sourceType: "mock" (practice/tests/favourites) | "test-series"
====================================================== */
const aiCache = new Map(); // per-session cache for static AI content
const cached = async (key, fn) => {
  if (aiCache.has(key)) return aiCache.get(key);
  const value = await fn();
  aiCache.set(key, value);
  return value;
};
const isTS = (sourceType) => sourceType === "test-series";

export const fetchDictionaryTerms = (questionId, sourceType, lang = "en") =>
  cached(`terms_${isTS(sourceType) ? "ts" : "mock"}_${questionId}_${lang}`, async () =>
    (await API.get(
      isTS(sourceType) ? `/ai/test-series-dictionary/for-question/${questionId}` : `/ai/dictionary/for-question/${questionId}`,
      lang && lang !== "en" ? { params: { lang } } : undefined
    )).data);

export const fetchTermExplanationById = (id, lang = "en") =>
  cached(`term_id_${id}_${lang}`, async () =>
    (await API.get(`/ai/dictionary/term-id/${id}`, lang && lang !== "en" ? { params: { lang } } : undefined)).data);

export const fetchTermExplanation = (term) =>
  cached(`term_${String(term).toLowerCase()}`, async () =>
    (await API.get(`/ai/dictionary/term/${encodeURIComponent(term)}`)).data);

// Pre-generated translations; untranslated questions come back null.
export const fetchTranslations = async (ids, sourceType, lang = "hi") =>
  (await API.get("/ai/translation/for-questions", {
    params: { ids: ids.join(","), lang, source: isTS(sourceType) ? "test_series" : "practice" },
  })).data?.translations || {};

export const fetchTranslation = async (id, sourceType, lang = "hi") =>
  (await API.get(`/ai/translation/for-question/${id}`, {
    params: { lang, source: isTS(sourceType) ? "test_series" : "practice" },
  })).data;

// Replies can take a while (stronger model) — 60s, and never auto-retried (POST).
export const sendChatMessage = async (questionId, message, hasAnswered, sourceType) =>
  (await API.post("/ai/chat/message", { questionId, message, hasAnswered, sourceType }, { timeout: 60000 })).data;

// questionId 0 = the student's general chat (no question in view).
export const fetchChatHistory = async (questionId, sourceType) =>
  (await API.get(`/ai/chat/history/${questionId || 0}`, { params: { sourceType } })).data;

// { used, limit, remaining, resets: "daily" | "never" } — 403 when not premium/trial.
export const fetchChatQuota = async () => (await API.get("/ai/chat/quota")).data;

export const fetchAppSettings = async () => (await API.get("/settings")).data;

/* ======================================================
   📕 ERROR BOOK · 🎬 TOPIC VIDEOS · ✅ TOPIC PROGRESS
====================================================== */
export const fetchErrorBook = async (userId) => (await API.get(`/error-book/${userId}`)).data;
export const removeFromErrorBook = async (userId, questionId) =>
  (await API.delete(`/error-book/${userId}/question/${questionId}`)).data;
// [{ topicId, youtubeId, youtubeUrl, isPremium, thumbnailUrl, topic: { id, name } }]
export const fetchTopicVideosByChapter = async (chapterId) => (await API.get(`/topic-videos/chapter/${chapterId}`)).data;
// Body { topicIds, questionIds, correct, answered } → { completedTopicIds }
export const completeTopicPractice = async (payload) => (await API.post("/topic-progress/complete", payload)).data;
// → { completedTopicIds: [mine], counts: { [topicId]: students completed } }
export const fetchChapterProgress = async (chapterId) => (await API.get(`/topic-progress/chapter/${chapterId}`)).data;
// [{ id, name, isPremium, questionCount }] in one call (replaces per-topic counting)
export const fetchTopicsWithCounts = async (chapterId) => (await API.get(`/topics/by-chapter-with-counts/${chapterId}`)).data;
// { id, name, ... } — used to name topics in analytics
export const fetchTopicById = async (id) => (await API.get(`/topics/${id}`)).data;
// Raw questions by id (My Tests: rebuild a server-saved test)
export const fetchQuestionsByIds = async (ids) => (await API.post("/questions/by-ids", { ids })).data;
// { counts: { [chapterId]: students who completed a topic in it } }
export const fetchSubjectChapterCounts = async (subjectId) => (await API.get(`/topic-progress/subject/${subjectId}`)).data;
// Logged-in test-series payment (app flow) — used for the printed copy (PHYSICAL)
export const createTSPackageOrder = async (packageId, purchaseType = "ETEST", coupon) =>
  (await API.post("/test-series/payment/create-order", { packageId, purchaseType, ...(coupon ? { coupon } : {}) })).data;
// All test series bundle (logged-in, app flow). Coupon = test-series coupon code.
export const createTSBundleOrder = async (purchaseType = "ETEST", coupon) =>
  (await API.post("/test-series/bundle/payment/create-order", { purchaseType, ...(coupon ? { coupon } : {}) })).data;
export const verifyTSBundlePayment = async (body) =>
  (await API.post("/test-series/bundle/payment/verify", body, { timeout: 60000 })).data;
// Test-series-only coupon check (admin "Applies To: Test Series"). Premium coupons are rejected.
export const validateTSCoupon = async (code, price) =>
  (await API.post("/coupons/validate", { code, planPrice: price, scope: "TEST_SERIES" })).data;
export const verifyTSPackagePayment = async (body) =>
  (await API.post("/test-series/payment/verify", body, { timeout: 60000 })).data;
