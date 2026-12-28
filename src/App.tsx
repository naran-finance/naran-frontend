import { Suspense, lazy } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CapabilitiesProvider } from "./context/CapabilitiesContext";
import { ShelfProvider } from "./context/ShelfContext";
import { ThemeProvider } from "./context/ThemeContext";
import { MembershipProvider } from "./context/MembershipContext";
import { ProgressProvider } from "./context/ProgressContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AccountNotice from "./components/AccountNotice";
import BookmarkNotice from "./components/notebook/BookmarkNotice";
import AppLayout from "./components/shell/AppLayout";
import PageTitle from "./components/shell/PageTitle";
import UsageTracker from "./components/shell/UsageTracker";
import { ADMIN_ENABLED } from "./lib/adminEnabled";
import HomePage from "./pages/HomePage";

// 핵심 진입(HomePage)만 정적 포함하고, 나머지 화면은 라우트 단위 lazy 청크로 분할해 초기 번들 크기를 줄인다.
const HistoryPage = lazy(() => import("./pages/HistoryPage"));
const LearnPage = lazy(() => import("./pages/LearnPage"));
const TodayPage = lazy(() => import("./pages/TodayPage"));
const PracticePage = lazy(() => import("./pages/PracticePage"));
const ProtocolLabPage = lazy(() => import("./pages/ProtocolLabPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const OAuthCallbackPage = lazy(() => import("./pages/OAuthCallbackPage"));
const ForgotPasswordPage = lazy(() => import("./pages/AccountRecoveryPages").then(m => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("./pages/AccountRecoveryPages").then(m => ({ default: m.ResetPasswordPage })));
const VerifyEmailPage = lazy(() => import("./pages/AccountRecoveryPages").then(m => ({ default: m.VerifyEmailPage })));
const StartPage = lazy(() => import("./pages/StartPage"));
const QuestionPage = lazy(() => import("./pages/QuestionPage"));
const ResultPage = lazy(() => import("./pages/ResultPage"));
const ExplorePage = lazy(() => import("./pages/ExplorePage"));
const ProductDetailPage = lazy(() => import("./pages/ProductDetailPage"));
const ModelLabPage = lazy(() => import("./pages/ModelLabPage"));
const GlossaryPage = lazy(() => import("./pages/GlossaryPage"));
const GlossaryDetailPage = lazy(() => import("./pages/GlossaryDetailPage"));
const CardsPage = lazy(() => import("./pages/CardsPage"));
const ReaderPage = lazy(() => import("./pages/ReaderPage"));
const BiasReportPage = lazy(() => import("./pages/BiasReportPage"));
const MyPage = lazy(() => import("./pages/MyPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const AdminCommunityPage = lazy(() => import("./pages/AdminCommunityPage"));
const AdminGlossaryPage = lazy(() => import("./pages/AdminGlossaryPage"));
const AdminLearningPage = lazy(() => import("./pages/AdminLearningPage"));
const AdminCertPage = lazy(() => import("./pages/AdminCertPage"));
const ReplayListPage = lazy(() => import("./pages/ReplayListPage"));
const CoursesPage = lazy(() => import("./pages/CoursesPage"));
const CourseMapPage = lazy(() => import("./pages/CourseMapPage"));
const ConceptPage = lazy(() => import("./pages/ConceptPage"));
const ToolsPage = lazy(() => import("./pages/ToolsPage"));
const ToolPage = lazy(() => import("./pages/ToolPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const ReplaySessionPage = lazy(() => import("./pages/ReplaySessionPage"));
const InvestingRoadmapPage = lazy(() => import("./pages/InvestingRoadmapPage"));
const MarketPage = lazy(() => import("./pages/MarketPage"));
const MarketSeriesPage = lazy(() => import("./pages/MarketSeriesPage"));
const EconCalendarPage = lazy(() => import("./pages/EconCalendarPage"));
const EconEventPage = lazy(() => import("./pages/EconEventPage"));
const PlatformHomePage = lazy(() => import("./pages/platform/HomePage"));
const FundListPage = lazy(() => import("./pages/platform/FundListPage"));
const FundDetailPage = lazy(() => import("./pages/platform/FundDetailPage"));
const ComparePage = lazy(() => import("./pages/platform/ComparePage"));
const GuideListPage = lazy(() =>
  import("./pages/platform/GuidePages").then(m => ({ default: m.GuideListPage })),
);
const GuideArticlePage = lazy(() =>
  import("./pages/platform/GuidePages").then(m => ({ default: m.GuideArticlePage })),
);
const AboutPage = lazy(() =>
  import("./pages/platform/GuidePages").then(m => ({ default: m.AboutPage })),
);
const AcademyPage = lazy(() => import("./pages/AcademyPage"));
const CertStudyLabPage = lazy(() => import("./pages/CertStudyLabPage"));
const CertNotesPage = lazy(() => import("./pages/cert/NotesPage"));
const CertNoteChapterPage = lazy(() => import("./pages/cert/NoteChapterPage"));
const CertFormulasPage = lazy(() => import("./pages/cert/FormulasPage"));
const CertQuestionPage = lazy(() => import("./pages/cert/CertQuestionPage"));
const PricingPage = lazy(() => import("./pages/PricingPage"));
const LabHubPage = lazy(() => import("./pages/LabHubPage"));
const QuantLabPage = lazy(() => import("./pages/QuantLabPage"));
const StrategyStudioPage = lazy(() => import("./pages/StrategyStudioPage"));
const ChartLabPage = lazy(() => import("./pages/ChartLabPage"));
const PredictArenaPage = lazy(() => import("./pages/PredictArenaPage"));
const FeedbackPage = lazy(() => import("./pages/FeedbackPage"));
const BookmarksPage = lazy(() => import("./pages/BookmarksPage"));
const MailSettingsPage = lazy(() => import("./pages/MailSettingsPage"));
const WeeklyPage = lazy(() => import("./pages/WeeklyPage"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const CommunityPage = lazy(() => import("./pages/CommunityPage"));
const WealthPage = lazy(() => import("./pages/WealthPage"));
const WelcomePage = lazy(() => import("./pages/WelcomePage"));
// 부품 안내 화면은 개발할 때와 캡처용 빌드에서만 연다. 실제 배포 빌드에는 코드도 실리지 않는다.
const STYLEGUIDE_ENABLED = import.meta.env.DEV || import.meta.env.VITE_STYLEGUIDE === "true";
const StyleguidePage = STYLEGUIDE_ENABLED ? lazy(() => import("./pages/StyleguidePage")) : null;
const PrivacyLegalPage = lazy(() =>
  Promise.all([import("./pages/LegalPage"), import("./content/legal")]).then(
    ([{ default: LegalPage }, { PRIVACY_POLICY }]) => ({
      default: function PrivacyRoute() {
        return <LegalPage doc={PRIVACY_POLICY} />;
      },
    }),
  ),
);
const TermsLegalPage = lazy(() =>
  Promise.all([import("./pages/LegalPage"), import("./content/legal")]).then(
    ([{ default: LegalPage }, { TERMS_OF_SERVICE }]) => ({
      default: function TermsRoute() {
        return <LegalPage doc={TERMS_OF_SERVICE} />;
      },
    }),
  ),
);

/** 알림과 공유로 들어온 글 주소. 커뮤니티 화면은 목록의 조건과 함께 ?post=로 글을 연다. */
function PostLink() {
  const { postId = "" } = useParams();
  return <Navigate to={`/community?${new URLSearchParams({ post: postId })}`} replace />;
}

/**
 * 학습, 용어, 시장 충격 실험, 모델 실험실은 진단 등급이나 로그인과 무관하게 열어 둔다(docs/09).
 * 진단, 이력, 내 학습, 관리 화면만 로그인이 필요하다.
 */
function Screens() {
  return (
    <ThemeProvider>
      <ShelfProvider>
        <MembershipProvider>
          <AuthProvider><ProgressProvider>
            <PageTitle />
            <UsageTracker />
            <AccountNotice />
            <BookmarkNotice />
            <Suspense fallback={null}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route element={<AppLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/today" element={<TodayPage />} />
                  <Route path="/academy" element={<AcademyPage />} />
                  <Route path="/academy/cert-lab" element={<CertStudyLabPage />} />
                  <Route path="/academy/cert-lab/notes" element={<CertNotesPage />} />
                  <Route path="/academy/cert-lab/notes/:slug" element={<CertNoteChapterPage />} />
                  <Route path="/academy/cert-lab/formulas" element={<CertFormulasPage />} />
                  <Route path="/academy/cert-lab/questions/:id" element={<CertQuestionPage />} />
                  <Route path="/lab" element={<LabHubPage />} />
                  <Route path="/quant" element={<QuantLabPage />} />
                  <Route path="/studio" element={<StrategyStudioPage />} />
                  <Route path="/chart-lab" element={<ChartLabPage />} />
                  <Route path="/predict" element={<PredictArenaPage />} />
                  <Route path="/community" element={<CommunityPage />} />
                  <Route path="/community/:postId" element={<PostLink />} />
                  <Route path="/wealth" element={<WealthPage />} />
                  <Route path="/pricing" element={<PricingPage />} />
                  <Route path="/etf" element={<PlatformHomePage />} />
                  <Route path="/funds" element={<FundListPage />} />
                  <Route path="/funds/:code" element={<FundDetailPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/guide" element={<GuideListPage />} />
                  <Route path="/guide/:slug" element={<GuideArticlePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/feedback" element={<FeedbackPage />} />
                  <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />
                  <Route path="/mail-settings" element={<MailSettingsPage />} />
                  <Route path="/glossary" element={<GlossaryPage />} />
                  <Route path="/glossary/cards" element={<CardsPage />} />
                  <Route path="/glossary/:slug" element={<GlossaryDetailPage />} />
                  <Route path="/reader" element={<ReaderPage />} />
                  <Route path="/learn" element={<LearnPage />} />
                  <Route path="/learn/:slug" element={<ConceptPage />} />
                  <Route path="/courses" element={<CoursesPage />} />
                  <Route path="/courses/:courseId" element={<CourseMapPage />} />
                  <Route path="/course" element={<Navigate to="/courses/securities-intro" replace />} />
                  <Route path="/roadmap" element={<Navigate to="/courses/mine" replace />} />
                  <Route path="/investing-roadmap" element={<InvestingRoadmapPage />} />
                  <Route path="/tools" element={<ToolsPage />} />
                  <Route path="/tools/:id" element={<ToolPage />} />
                  <Route path="/market" element={<MarketPage />} />
                  <Route path="/market/calendar" element={<EconCalendarPage />} />
                  <Route path="/market/calendar/:id" element={<EconEventPage />} />
                  <Route path="/market/:id" element={<MarketSeriesPage />} />
                  <Route path="/privacy" element={<PrivacyLegalPage />} />
                  <Route path="/terms" element={<TermsLegalPage />} />
                  <Route path="/protocol" element={<ProtocolLabPage />} />
                  <Route path="/practice" element={<PracticePage />} />
                  <Route path="/models" element={<ModelLabPage />} />
                  <Route path="/replay" element={<ReplayListPage />} />
                  <Route path="/replay/:sessionId" element={<ProtectedRoute><ReplaySessionPage /></ProtectedRoute>} />
                  <Route path="/start" element={<ProtectedRoute><StartPage /></ProtectedRoute>} />
                  <Route path="/diagnosis" element={<ProtectedRoute><QuestionPage /></ProtectedRoute>} />
                  <Route path="/result/:assessmentId" element={<ProtectedRoute><ResultPage /></ProtectedRoute>} />
                  <Route path="/explore/:assessmentId" element={<ProtectedRoute><ExplorePage /></ProtectedRoute>} />
                  <Route path="/product/:productId" element={<ProtectedRoute><ProductDetailPage /></ProtectedRoute>} />
                  <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
                  <Route path="/me" element={<ProtectedRoute><MyPage /></ProtectedRoute>} />
                  <Route path="/welcome" element={<ProtectedRoute><WelcomePage /></ProtectedRoute>} />
                  <Route path="/me/weekly" element={<ProtectedRoute><WeeklyPage /></ProtectedRoute>} />
                  <Route path="/me/bias-report" element={<BiasReportPage />} />
                  <Route path="/bookmarks" element={<BookmarksPage />} />
                  <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
                  <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
                  {ADMIN_ENABLED && (
                    <>
                      <Route path="/admin" element={<ProtectedRoute><AdminDashboardPage /></ProtectedRoute>} />
                      <Route path="/admin/community" element={<ProtectedRoute><AdminCommunityPage /></ProtectedRoute>} />
                      <Route path="/admin/glossary" element={<ProtectedRoute><AdminGlossaryPage /></ProtectedRoute>} />
                      <Route path="/admin/learning" element={<ProtectedRoute><AdminLearningPage /></ProtectedRoute>} />
                      <Route path="/admin/cert" element={<ProtectedRoute><AdminCertPage /></ProtectedRoute>} />
                    </>
                  )}
                  {StyleguidePage && <Route path="/styleguide" element={<StyleguidePage />} />}
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </ProgressProvider></AuthProvider>
        </MembershipProvider>
      </ShelfProvider>
    </ThemeProvider>
  );
}

/** 자료 상태를 먼저 받아 메뉴와 화면이 함께 쓴다. 로그인보다 바깥에 둬서, 로그인이 바뀌어도 다시 받지 않는다. */
export default function App() {
  return <CapabilitiesProvider><Screens /></CapabilitiesProvider>;
}
