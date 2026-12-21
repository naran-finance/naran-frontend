import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ShelfProvider } from "./context/ShelfContext";
import { ThemeProvider } from "./context/ThemeContext";
import { MembershipProvider } from "./context/MembershipContext";
import ProtectedRoute from "./components/ProtectedRoute";
import PageTitle from "./components/PageTitle";
import ScrollProgress from "./components/ScrollProgress";
import HomePage from "./pages/HomePage";
import HistoryPage from "./pages/HistoryPage";
import LearnPage from "./pages/LearnPage";
import PracticePage from "./pages/PracticePage";
import LoginPage from "./pages/LoginPage";
import StartPage from "./pages/StartPage";
import QuestionPage from "./pages/QuestionPage";
import ResultPage from "./pages/ResultPage";
import ExplorePage from "./pages/ExplorePage";
import ProductDetailPage from "./pages/ProductDetailPage";
import ModelLabPage from "./pages/ModelLabPage";
import GlossaryPage from "./pages/GlossaryPage";
import GlossaryDetailPage from "./pages/GlossaryDetailPage";
import MyPage from "./pages/MyPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import AdminGlossaryPage from "./pages/AdminGlossaryPage";
import AdminLearningPage from "./pages/AdminLearningPage";
import ReplayListPage from "./pages/ReplayListPage";
import CoursePage from "./pages/CoursePage";
import SettingsPage from "./pages/SettingsPage";
import NotFoundPage from "./pages/NotFoundPage";
import ReplaySessionPage from "./pages/ReplaySessionPage";
import RoadmapPage from "./pages/RoadmapPage";
import InvestingRoadmapPage from "./pages/InvestingRoadmapPage";
import MarketPage from "./pages/MarketPage";
import LegalPage from "./pages/LegalPage";
import PlatformHomePage from "./pages/platform/HomePage";
import FundListPage from "./pages/platform/FundListPage";
import FundDetailPage from "./pages/platform/FundDetailPage";
import ComparePage from "./pages/platform/ComparePage";
import { AboutPage, GuideArticlePage, GuideListPage } from "./pages/platform/GuidePages";
import AcademyPage from "./pages/AcademyPage";
import PricingPage from "./pages/PricingPage";
import QuantLabPage from "./pages/QuantLabPage";
import StrategyStudioPage from "./pages/StrategyStudioPage";
import ChartLabPage from "./pages/ChartLabPage";
import PredictArenaPage from "./pages/PredictArenaPage";
import CommunityPage from "./pages/CommunityPage";
import WealthPage from "./pages/WealthPage";
import { PRIVACY_POLICY, TERMS_OF_SERVICE } from "./content/legal";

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
            <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/academy" element={<AcademyPage />} />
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
        <Route path="/glossary" element={<GlossaryPage />} />
        <Route path="/glossary/:slug" element={<GlossaryDetailPage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/course" element={<CoursePage />} />
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/investing-roadmap" element={<InvestingRoadmapPage />} />
        <Route path="/market" element={<MarketPage />} />
        <Route path="/privacy" element={<LegalPage doc={PRIVACY_POLICY} />} />
        <Route path="/terms" element={<LegalPage doc={TERMS_OF_SERVICE} />} />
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
          </AuthProvider>
        </MembershipProvider>
      </ShelfProvider>
    </ThemeProvider>
  );
}
