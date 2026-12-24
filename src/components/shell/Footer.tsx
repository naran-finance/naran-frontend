import { Link, useLocation } from "react-router-dom";
import { SECTIONS, SERVICE } from "../../content/nav";

/** 공통 푸터: 교육 서비스 고지, 구역으로 가는 링크, 약관과 의견 보내기. 화면 하나하나는 머리글과 전체 메뉴에서 찾는다. */
export default function Footer() {
  const { pathname } = useLocation();
  return (
    <footer className="foot">
      <div className="foot-in">
        <div className="foot-about">
          <strong>나란</strong>
          <p>
            나란은 금융을 배우고 상품 정보를 비교하는 교육 서비스입니다. 매매 주문, 종목 추천, 투자 자문을 하지 않습니다.
            자료마다 출처와 기준일을 함께 적습니다.
          </p>
        </div>
        <div className="foot-links">
          <nav className="foot-map" aria-label="구역 바로 가기">
            {SECTIONS.map(section => <Link key={section.id} to={section.pages[0].to}>{section.label}</Link>)}
          </nav>
          <nav aria-label={SERVICE.label}>
            {SERVICE.pages.map(page => (
              <Link key={page.to} to={page.to} state={{ from: pathname }}>{page.to === "/privacy" ? <strong>{page.label}</strong> : page.label}</Link>
            ))}
          </nav>
        </div>
        <p className="foot-copy">© {new Date().getFullYear()} 나란</p>
      </div>
    </footer>
  );
}
