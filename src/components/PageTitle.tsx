import { useEffect } from "react";
import { matchPath, useLocation } from "react-router-dom";

/** 경로별 탭 제목. 스크린리더와 브라우저 기록에서 화면을 구분할 수 있게 한다. 먼저 맞는 항목을 쓴다. */
const TITLES: [string, string][] = [
  ["/", "증권업과 금융상품 학습"],
  ["/today", "오늘의 학습"],
  ["/etf", "ETF/펀드, 나란히 놓고 보세요"],
  ["/academy/cert-lab", "투자자산운용사 스터디 랩"],
  ["/academy", "증권 아카데미"],
  ["/quant", "Quant Lab"],
  ["/studio", "전략 스튜디오"],
  ["/chart-lab", "차트 작도 랩"],
  ["/predict", "오를까요? 예측 챌린지"],
  ["/community", "커뮤니티 라운지"],
  ["/wealth", "자산/RA 샌드박스"],
  ["/pricing", "Free/Pro 멤버십"],
  ["/funds/:code", "상품 상세"],
  ["/funds", "ETF/펀드 찾기"],
  ["/compare", "ETF/펀드 비교"],
  ["/guide/:slug", "ETF/펀드 가이드"],
  ["/guide", "ETF/펀드 가이드"],
  ["/about", "나란 소개"],
  ["/login", "로그인"],
  ["/oauth/callback", "간편 로그인"],
  ["/forgot-password", "비밀번호 찾기"],
  ["/reset-password", "새 비밀번호 정하기"],
  ["/verify-email", "이메일 확인"],
  ["/course", "증권업 입문 과정"],
  ["/roadmap", "성향별 학습 로드맵"],
  ["/investing-roadmap", "투자 로드맵"],
  ["/market", "금리, 환율, 주식 차트"],
  ["/privacy", "개인정보 처리방침"],
  ["/terms", "이용약관"],
  ["/learn", "개념 학습"],
  ["/glossary/:slug", "용어 상세"],
  ["/glossary", "주식 용어 사전"],
  ["/practice", "모의투자"],
  ["/replay/:sessionId", "차트 복기 진행"],
  ["/replay", "차트 복기"],
  ["/models", "모델 실험실"],
  ["/start", "성향 진단 시작"],
  ["/diagnosis", "성향 진단"],
  ["/result/:assessmentId", "진단 결과"],
  ["/explore/:assessmentId", "탐색 카테고리"],
  ["/product/:productId", "상품 상세"],
  ["/history", "진단 이력"],
  ["/me/bias-report", "내 투자 편향 리포트"],
  ["/me", "내 학습"],
  ["/settings", "계정 설정"],
  ["/admin/glossary", "용어 관리"],
  ["/admin/learning", "학습 개념 관리"],
  ["/admin", "관리자 대시보드"],
  ["/admin/*", "관리자"],
];

export default function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const found = TITLES.find(([pattern]) => matchPath({ path: pattern, end: true }, pathname));
    document.title = `${found ? found[1] : "페이지를 찾을 수 없습니다"} | 나란`;
  }, [pathname]);
  return null;
}
