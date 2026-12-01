import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { SelectedTopicsProvider } from "./contexts/SelectedTopicsContext";
import { SelectedQuestionTypesProvider } from "./contexts/SelectedQuestionTypesContext";
import { TestProvider } from "./contexts/TestContext";
import { SubscriptionProvider } from "./contexts/SubscriptionContext";
import { GuestTimerProvider } from "./contexts/GuestTimerContext";
import RouteGuard from "./components/RouteGuard.jsx";
import Layout from "./components/user/Layout";
import Dashboard from "./app/user/dashboard/page";
import UiKitPage from "./app/ui-kit/page";
import NotFoundPage from "./app/not-found/page";
import ErrorBookPage from "./app/user/error-book/page";
import TSPackagesPage from "./app/user/test-series/PackagesPage";
import TSPackageTestsPage from "./app/user/test-series/PackageTestsPage";
import TSPlayPage from "./app/user/test-series/PlayPage";
import TSResultPage from "./app/user/test-series/ResultPage";
import TSReattemptPage from "./app/user/test-series/ReattemptPage";

// Import the hook
import useDevProtector from "./hooks/useDevProtector";

// Public pages
import LandingPage from "./app/home/page";
import LoginPage from "./app/otpAuthPage/page";
import OtpAuthPage from "./app/otpAuthPage/page";

import RegisterPage from "./app/register/page";
import PrivacyPolicy from "./app/privacy-policy/page";
import TermsAndConditions from "./app/terms-and-conditions/page";
import About from "./app/about/page";
import PlaystoreTerms from "./app/playstore-terms/page";
import ApplestoreTerms from "./app/applestore-terms/page";
import ApplestorePrivacy from "./app/applestore-privacy/page";
import PlaystorePrivacy from "./app/playstore-privacy/page";

// Public store (guest checkout)
import StoreLayout from "./app/public-store/StoreLayout";
import PlansPage from "./app/public-store/PlansPage";
import TestSeriesPage from "./app/public-store/TestSeriesPage";
import TestSeriesDetailPage from "./app/public-store/TestSeriesDetailPage";
import PublicCheckoutPage from "./app/public-store/CheckoutPage";
import PaymentResultPage from "./app/public-store/PaymentResultPage";


// User dashboard pages
import ResultPage from "./app/user/progress/page";
import NeetScorePredictorPage from "./app/user/neet-score-predictor/page";
import Leaderboard from "./app/user/leaderboard/page";
import FavoriteQuestionsPage from "./app/user/favorite/page";
import FAQPage from "./app/user/faq/page";
import NewsListPage from "./app/user/news/page";
import NotificationsPage from "./app/user/notifications/page";

import NewsDetailPage from "./app/user/news/single-news/page";
import UserSettings from "./app/user/settings/page";

import PracticePage from "./app/user/practice/page";
import TestPage from "./app/user/test/page";
import MyTestsPage from "./app/user/my-tests/page";
import StudyMaterialsPage from "./app/user/study-materials/page";

// Step components (Practice)
import Subject from "@/components/practice/subject";
import Chapter from "@/components/practice/chapter";
import TopicsPage from "@/components/practice/topics";
import QuestiontypePage from "@/components/practice/questiontype";

// Step components (Test)
import Portion from "@/components/test/test-postion";
import TestSubject from "@/components/test/test-subject";
import TestChapter from "@/components/test/test-chapter";
import TestTopics from "@/components/test/test-topic";

// Step components (Study Materials)
import MeterialsSubject from "@/components/study-material/subject";
import MeterialsChapter from "@/components/study-material/chapter";
import MeterialsTopicsPage from "@/components/study-material/topics";

// free materials pages
import FreeMaterialsSubject from "./app/freeMaterials/FreeMaterialsSubject";
import FreeMaterialsChapter from "./app/freeMaterials/FreeMaterialsChapter";
import FreeMaterialsList from "./app/freeMaterials/FreeMaterialsList";
import FreeMaterialsMedia from "./app/freeMaterials/FreeMaterialsMedia";

// Redirects a legacy route to a new one while keeping the query string
// (e.g. /user/checkout?plan=NEET_2027&coupon=X -> /checkout?plan=NEET_2027&coupon=X).
function RedirectWithQuery({ to }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function App() {

  return (
    <TestProvider>
      <SubscriptionProvider>
        <SelectedTopicsProvider>
          <SelectedQuestionTypesProvider>
            <RouteGuard>
              <Routes>
                {/* Public routes - WITHOUT GuestTimerProvider */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<OtpAuthPage />} />
                {/* Hidden review page for the shared UI kit (not in any menu) */}
                <Route path="/ui-kit" element={<UiKitPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                <Route path="/about" element={<About />} />
                <Route path="/playstore-terms" element={<PlaystoreTerms />} />
                <Route path="/applestore-terms" element={<ApplestoreTerms />} />
                <Route path="/applestore-privacy" element={<ApplestorePrivacy />} />
                <Route path="/playstore-privacy" element={<PlaystorePrivacy />} />

                {/* Public store (guest checkout) */}
                <Route element={<StoreLayout />}>
                  <Route path="/plans" element={<PlansPage />} />
                  <Route path="/test-series" element={<TestSeriesPage />} />
                  <Route path="/test-series/:id" element={<TestSeriesDetailPage />} />
                  <Route path="/checkout" element={<PublicCheckoutPage />} />
                  <Route path="/payment/success" element={<PaymentResultPage variant="success" />} />
                  <Route path="/payment/pending" element={<PaymentResultPage variant="pending" />} />
                  <Route path="/payment/failed" element={<PaymentResultPage variant="failed" />} />
                </Route>

                {/* Legacy redirects */}
                <Route path="/pricing" element={<RedirectWithQuery to="/plans" />} />
                <Route path="/user/subscription" element={<RedirectWithQuery to="/plans" />} />
                <Route path="/user/checkout" element={<RedirectWithQuery to="/checkout" />} />

                {/* Flow entry routes - WITH GuestTimerProvider */}
                <Route
                  path="/user/practice"
                  element={
                    <GuestTimerProvider>
                      <PracticePage />
                    </GuestTimerProvider>
                  }
                />
                <Route
                  path="/user/test"
                  element={
                    <GuestTimerProvider>
                      <TestPage />
                    </GuestTimerProvider>
                  }
                />
                {/* Test-series result + reattempt: full screen too */}
                <Route path="/user/test-series/result/:testId" element={<GuestTimerProvider><TSResultPage /></GuestTimerProvider>} />
                <Route path="/user/test-series/result/:testId/reattempt" element={<GuestTimerProvider><TSReattemptPage /></GuestTimerProvider>} />
                {/* Test-series test: full screen like the normal test (no sidebar) */}
                <Route
                  path="/user/test-series/test/:testId"
                  element={
                    <GuestTimerProvider>
                      <TSPlayPage />
                    </GuestTimerProvider>
                  }
                />

                {/* User routes - WITH GuestTimerProvider */}
                <Route
                  path="/user"
                  element={
                    <GuestTimerProvider>
                      <Layout />
                    </GuestTimerProvider>
                  }
                >
                  <Route path="study/topics/:topicId/materials" element={<StudyMaterialsPage />} />

                  {/* Dashboard flow */}
                  <Route path="dashboard" element={<Dashboard />}>
                    <Route index element={<Subject />} />

                    {/* Practice flow */}
                    <Route path="practice/subjects" element={<Subject />} />
                    <Route path="practice/:subjectId/chapters" element={<Chapter />} />
                    <Route path="practice/:chapterId/topics" element={<TopicsPage />} />
                    <Route path="practice/:chapterId/questiontypes" element={<QuestiontypePage />} />

                    {/* Test flow */}
                    <Route path="test/portions" element={<Portion />} />
                    <Route path="test/:portionId/subjects" element={<TestSubject />} />
                    <Route path="test/:subjectId/:portionId/chapters" element={<TestChapter />} />
                    <Route path="test/:chapterId/topics" element={<TestTopics />} />
                    <Route path="test/:topicId/questiontypes" element={<QuestiontypePage />} />

                    {/* Test series packages as a home tab (tests open full page) */}
                    <Route path="test-series" element={<TSPackagesPage embedded />} />

                    {/* Study material flow */}
                    <Route path="study/subjects" element={<MeterialsSubject />} />
                    <Route path="study/subjects/:subjectId/chapters" element={<MeterialsChapter />} />
                    <Route path="study/chapters/:chapterId/topics" element={<MeterialsTopicsPage />} />
                  </Route>

                  {/* Other user pages */}
                  <Route path="my-tests" element={<MyTestsPage />} />
                  <Route path="progress" element={<ResultPage />} />
                  <Route path="neet-score-predictor" element={<NeetScorePredictorPage />} />
                  <Route path="leaderboard" element={<Leaderboard />} />
                  <Route path="favorites" element={<FavoriteQuestionsPage />} />
                  <Route path="faq" element={<FAQPage />} />
                  <Route path="news" element={<NewsListPage />} />
                  <Route path="news/:id" element={<NewsDetailPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="settings" element={<UserSettings />} />
                  <Route path="error-book" element={<ErrorBookPage />} />

                  {/* ---- Test Series (logged-in students; backend decides locks) ---- */}
                  <Route path="test-series" element={<TSPackagesPage />} />
                  <Route path="test-series/:packageId" element={<TSPackageTestsPage />} />

                  {/* ---- Free Materials Flow ---- */}

                  <Route
                    path="free-materials"
                    element={<FreeMaterialsSubject />}
                  />

                  <Route
                    path="free-materials/subject/:subjectId"
                    element={<FreeMaterialsChapter />}
                  />

                  <Route
                    path="free-materials/chapter/:chapterId"
                    element={<FreeMaterialsList />}
                  />

                  <Route
                    path="free-materials/media/:chapterId"
                    element={<FreeMaterialsMedia />}
                  />

                  {/* Unknown /user/... address */}
                  <Route path="*" element={<NotFoundPage inLayout />} />

                </Route>

                {/* Unknown address anywhere else */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </RouteGuard>
          </SelectedQuestionTypesProvider>
        </SelectedTopicsProvider>
      </SubscriptionProvider>
    </TestProvider>
  );
}

export default App;
