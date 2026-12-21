import { NavLink } from "react-router-dom";

const TABS = [
  { to: "/admin", label: "대시보드", end: true },
  { to: "/admin/glossary", label: "용어", end: false },
  { to: "/admin/learning", label: "학습 개념, 확인 문제", end: false },
];

/** 관리자 콘솔 탭. 통합 대시보드와 용어, 학습 개념 운영 화면을 오간다. */
export default function AdminTabs() {
  return (
    <nav className="tab-row admin-tabs" aria-label="관리자 메뉴">
      {TABS.map(tab => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => `tab-button${isActive ? " is-active" : ""}`}
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
