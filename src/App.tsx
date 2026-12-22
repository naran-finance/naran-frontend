import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ShelfProvider } from "./context/ShelfContext";
import { ThemeProvider } from "./context/ThemeContext";
import { MembershipProvider } from "./context/MembershipContext";
import ProtectedRoute from "./components/ProtectedRoute";
import PageTitle from "./components/PageTitle";
import GuestSyncNotice from "./components/GuestSyncNotice";
import ScrollProgress from "./components/ScrollProgress";
import Header from "./components/Header";
import { PageSkeleton } from "./components/Skeleton";
import HomePage from "./pages/HomePage";

// 핵심 진입(HomePage)만 정적 포함하고, 나머지 화면은 라우트 단위 lazy 청크로 분할해 초기 번들 크기를 줄인다.
const HistoryPage = lazy(() => import("./pages/HistoryPage"));
const LearnPage = lazy(() => import("./pages/LearnPage"));
const TodayPage = lazy(() => import("./pages/TodayPage"));
const PracticePage = lazy(() => import("./pages/PracticePage"));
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
const BiasReportPage = lazy(() => import("./pages/BiasReportPage"));
const MyPage = lazy(() => import("./pages/MyPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const AdminGlossaryPage = lazy(() => import("./pages/AdminGlossaryPage"));
const AdminLearningPage = lazy(() => import("./pages/AdminLearningPage"));
const ReplayListPage = lazy(() => import("./pages/ReplayListPage"));
const CoursePage = lazy(() => import("./pages/CoursePage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const ReplaySessionPage = lazy(() => import("./pages/ReplaySessionPage"));
const RoadmapPage = lazy(() => import("./pages/RoadmapPage"));
const InvestingRoadmapPage = lazy(() => import("./pages/InvestingRoadmapPage"));
const MarketPage = lazy(() => import("./pages/MarketPage"));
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
const PricingPage = lazy(() => import("./pages/PricingPage"));
const QuantLabPage = lazy(() => import("./pages/QuantLabPage"));
const StrategyStudioPage = lazy(() => import("./pages/StrategyStudioPage"));
const ChartLabPage = lazy(() => import("./pages/ChartLabPage"));
const PredictArenaPage = lazy(() => import("./pages/PredictArenaPage"));
const CommunityPage = lazy(() => import("./pages/CommunityPage"));
const WealthPage = lazy(() => import("./pages/WealthPage"));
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

function RouteFallback() {
  return (
    <div className="app-page">
      <Header />
      <main className="journey-main" style={{ paddingTop: 40 }}>
        <PageSkeleton rows={4} variant="cards" label="화면을 불러오는 중입니다" />
      </main>
    </div>
  );
}

/**
 * A안: 공개 운영 빌드에서는 VITE_ADMIN_ENABLED가 설정되지 않으므로 /admin 라우트 자체를 노출하지 않는다(404).
 * 로컬 실행 스크립트(start-local.ps1)에서만 VITE_ADMIN_ENABLED=true로 연다.
 */
const ADMIN_ENABLED = import.meta.env.VITE_ADMIN_ENABLED === "true";

/**
 * 학습, 용어, 모의투자, 모델 실험실은 진단 등급이나 로그인과 무관하게 열어 둔다(docs/09).
 * 진단, 이력, 내 학습, 관리 화면만 로그인이 필요하다.
 */
export default function App() {
  return (
    <ThemeProvider>
      <ShelfProvider>
        <MembershipProvider>
          <AuthProvider>
            <ScrollProgress />
            <PageTitle />
            <GuestSyncNotice />
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/today" element={<TodayPage />} />
                <Route path="/academy" element={<AcademyPage />} />
                <Route path="/academy/cert-lab" element={<CertStudyLabPage />} />
                <Route path="/quant" element={<QuantLabPage />} />
                <Route path="/studio" element={<StrategyStudioPage />} />
                <Route path="/chart-lab" element={<ChartLabPage />} />
                <Route path="/predict" element={<PredictArenaPage />} />
                <Route path="/community" element={<CommunityPage />} />
                <Route path="/wealth" element={<WealthPage />} />
                <Route path="/pricing" element={<PricingPage />} />
                <Route path="/etf" element={<PlatformHomePage />} />
                <Route path="/funds" element={<FundListPage />} />
                <Route path="/funds/:code" element={<FundDetailPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/guide" element={<GuideListPage />} />
                <Route path="/guide/:slug" element={<GuideArticlePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/glossary" element={<GlossaryPage />} />
                <Route path="/glossary/:slug" element={<GlossaryDetailPage />} />
                <Route path="/learn" element={<LearnPage />} />
                <Route path="/course" element={<CoursePage />} />
                <Route path="/roadmap" element={<RoadmapPage />} />
                <Route path="/investing-roadmap" element={<InvestingRoadmapPage />} />
                <Route path="/market" element={<MarketPage />} />
                <Route path="/privacy" element={<PrivacyLegalPage />} />
                <Route path="/terms" element={<TermsLegalPage />} />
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
                <Route path="/me/bias-report" element={<BiasReportPage />} />
                <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
                {ADMIN_ENABLED && (
                  <>
                    <Route path="/admin" element={<ProtectedRoute><AdminDashboardPage /></ProtectedRoute>} />
                    <Route path="/admin/glossary" element={<ProtectedRoute><AdminGlossaryPage /></ProtectedRoute>} />
                    <Route path="/admin/learning" element={<ProtectedRoute><AdminLearningPage /></ProtectedRoute>} />
                  </>
                )}

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </MembershipProvider>
      </ShelfProvider>
    </ThemeProvider>
  );
}
