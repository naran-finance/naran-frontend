import { Link } from "react-router-dom";
import Brand from "./Brand";

const FOOTER_LINKS = [
  { to: "/market", label: "증권/시장" },
  { to: "/academy", label: "증권 아카데미" },
  { to: "/course", label: "입문 과정" },
  { to: "/glossary", label: "용어 사전" },
  { to: "/replay", label: "차트 복기" },
  { to: "/etf", label: "ETF/펀드" },
  { to: "/compare", label: "비교함" },
  { to: "/practice", label: "모의투자" },
  { to: "/roadmap", label: "학습 로드맵" },
  { to: "/guide", label: "가이드" },
  { to: "/pricing", label: "멤버십" },
  { to: "/about", label: "서비스 소개" },
];

/** 공통 푸터: 바로가기 줄, 서비스 소개, 교육 서비스 고지, 약관, 처리방침, 제휴/광고 문의 링크. */
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav className="footer-links" aria-label="하단 바로가기">
        <div className="site-footer-inner">
          {FOOTER_LINKS.map(link => <Link key={link.to} to={link.to}>{link.label}</Link>)}
        </div>
      </nav>
      <div className="site-footer-inner footer-body">
        <Brand compact />
        <div className="footer-info">
          <p><strong>나란 (naran)</strong> 증권과 주식 구조 학습부터 ETF/펀드 비교까지 제공하는 금융 정보 서비스</p>
          <p>나란은 금융 교육 및 정보 비교 서비스입니다. 실제 매매, 종목 추천, 투자 자문을 제공하지 않습니다. 데이터 출처와 기준일은 각 항목에 표시합니다.</p>
          <nav className="footer-legal" aria-label="약관, 정책, 문의">
            <Link to="/terms">이용약관</Link>
            <Link to="/privacy" className="footer-legal-privacy">개인정보 처리방침</Link>
            <Link to="/about#contact">제휴 및 광고 문의</Link>
          </nav>
          <p className="footer-copy">© {new Date().getFullYear()} 나란 (naran). Compare calmly, learn at your own pace.</p>
        </div>
        <button type="button" className="footer-top-button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          맨 위로 <span aria-hidden="true">↑</span>
        </button>
      </div>
    </footer>
  );
}
