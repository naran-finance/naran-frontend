import { NavLink } from "react-router-dom";
import type { Permission } from "../api/types";
import { useAuth } from "../context/AuthContext";

const PAGES: { to: string; label: string; need: Permission }[] = [
  { to: "/admin", label: "운영 현황", need: "OVERVIEW_READ" },
  { to: "/admin/community", label: "운영팀 글", need: "COMMUNITY_MODERATE" },
  { to: "/admin/glossary", label: "용어", need: "CONTENT_EDIT" },
  { to: "/admin/learning", label: "학습 개념", need: "CONTENT_EDIT" },
  { to: "/admin/cert", label: "투운사 문항", need: "CERT_REVIEW" },
];

/** 운영 화면을 오가는 메뉴. 공개 메뉴(nav.ts)에는 없는 주소라 구역 탭과 같은 모양으로 따로 그린다. 맡은 일만 보인다. */
export default function AdminTabs() {
  const { can } = useAuth();
  const pages = PAGES.filter(page => can(page.need));
  if (pages.length < 2) return null;
  return (
    <nav className="lnb" aria-label="운영 메뉴">
      <div className="lnb-in">
        {pages.map(page => <NavLink key={page.to} to={page.to} end>{page.label}</NavLink>)}
      </div>
    </nav>
  );
}
