import { Link, useLocation } from "react-router-dom";
import { SECTIONS, SERVICE } from "../../content/nav";

/** 공통 푸터: 전체 화면 목록, 교육 서비스 고지, 약관과 의견 보내기. */
export default function Footer() {
  const { pathname } = useLocation();
  const single = SECTIONS.filter(section => section.pages.length === 1);
  const groups = SECTIONS.filter(section => section.pages.length > 1);
  return (
    <footer className="foot">
      <div className="foot-in">
        <nav className="foot-map" aria-label="전체 화면">
          {groups.map(section => (
            <div key={section.id}>
              <strong>{section.label}</strong>
              <ul>{section.pages.map(page => <li key={page.to}><Link to={page.to}>{page.label}</Link></li>)}</ul>
            </div>
          ))}
          <div>
            <strong>함께 쓰는 곳</strong>
            <ul>{single.map(section => <li key={section.id}><Link to={section.pages[0].to}>{section.label}</Link></li>)}</ul>
          </div>
        </nav>
        <div className="foot-note">
          <p>
            나란은 금융을 배우고 상품 정보를 비교하는 교육 서비스입니다. 매매 주문, 종목 추천, 투자 자문을 하지 않습니다.
            자료마다 출처와 기준일을 함께 적습니다.
          </p>
          <nav aria-label={SERVICE.label}>
            {SERVICE.pages.map(page => (
              <Link key={page.to} to={page.to} state={{ from: pathname }}>{page.to === "/privacy" ? <strong>{page.label}</strong> : page.label}</Link>
            ))}
          </nav>
          <p>© {new Date().getFullYear()} 나란</p>
        </div>
      </div>
    </footer>
  );
}
