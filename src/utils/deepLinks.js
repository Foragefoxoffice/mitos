// Admin "deep link" screen names (React Navigation routes in the app) → web routes.
const MAP = {
  Home: "/user/dashboard",
  PracticeHome: "/user/dashboard/practice/subjects",
  TestHome: "/user/dashboard/test/portions",
  UserAnalytics: "/user/progress",
  TestSeriesPackages: "/user/test-series",
  Leaderboard: "/user/leaderboard",
  FavoriteQuestions: "/user/favorites",
  MyTests: "/user/my-tests",
  ErrorBook: "/user/error-book",
  StudyHome: "/user/dashboard/study/subjects",
  Subscription: "/plans",
};
/** Web path for a notification's deepLinkScreen, or null (no link / already here). */
export const deepLinkPath = (screen) => (screen && MAP[screen]) || null;
