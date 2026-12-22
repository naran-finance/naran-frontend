import { NavLink } from "react-router-dom";

const PAGES = [
  { to: "/admin", label: "운영 현황" },
  { to: "/admin/glossary", label: "용어" },
  { to: "/admin/learning", label: "학습 개념" },
];

/** 관리자 화면 셋을 오가는 메뉴. 공개 메뉴(nav.ts)에는 없는 주소라 구역 탭과 같은 모양으로 따로 그린다. */
export default function AdminTabs() {
  return (
    <nav className="lnb" aria-label="관리자 메뉴">
      <div className="lnb-in">
        {PAGES.map(page => <NavLink key={page.to} to={page.to} end>{page.label}</NavLink>)}
      </div>
    </nav>
  );
}
