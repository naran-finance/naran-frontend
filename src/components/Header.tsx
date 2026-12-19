import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import Brand from "./Brand";

const PUBLIC_LINKS = [
  { to: "/market", label: "증권/시장" },
  { to: "/academy", label: "증권 아카데미" },
  { to: "/quant", label: "퀀트 랩" },
  { to: "/wealth", label: "자산/RA" },
  { to: "/community", label: "커뮤니티" },
  { to: "/glossary", label: "용어 사전" },
  { to: "/etf", label: "ETF/펀드" },
  { to: "/pricing", label: "멤버십" },
];

/**
 * 상단 메뉴: 핵심 7개 메뉴로 압축해 시각 밀도를 낮추고, 전역 라이트/다크 토글을 제공한다.
 */
export default function Header() {
  const { user, logout } = useAuth();
  const { resolved, toggle } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const links = PUBLIC_LINKS;

  const signOut = async () => {
    setOpen(false);
    try { await logout(); } catch { /* 로컬 세션은 이미 정리됨 */ }
    navigate("/");
  };

  const themeButton = (
    <button
      type="button"
      className="theme-toggle-btn"
      onClick={toggle}
      aria-label={resolved === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"}
      title={resolved === "dark" ? "라이트 모드" : "다크 모드"}
    >
      {resolved === "dark" ? (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" fill="currentColor" />
          <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
          </g>
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor" />
        </svg>
      )}
      <span>{resolved === "dark" ? "라이트" : "다크"}</span>
    </button>
  );

  const utility = user ? (
    <>
      {themeButton}
      <NavLink to="/start" className="nav-primary-action" onClick={() => setOpen(false)}>성향 진단</NavLink>
      <NavLink to="/settings" className="header-account-link" aria-label={`${user.name} 님 계정 설정`} onClick={() => setOpen(false)}>
        <span className="avatar" aria-hidden="true">{user.name.charAt(0)}</span>
        <span className="header-name">{user.name} 님</span>
      </NavLink>
      <NavLink to="/me" onClick={() => setOpen(false)}>내 학습</NavLink>
      <button type="button" onClick={signOut}>로그아웃</button>
    </>
  ) : (
    <>
      {themeButton}
      <button type="button" className="nav-primary-action" onClick={() => { setOpen(false); navigate("/login"); }}>로그인</button>
      <button type="button" onClick={() => { setOpen(false); navigate("/login", { state: { tab: "signup" } }); }}>회원가입</button>
    </>
  );

  return (
    <header className="site-header">
      <div className="site-utility">
        <nav className="site-utility-inner" aria-label="계정과 이용 안내">
          {utility}
          <Link to="/guide">가이드</Link>
        </nav>
      </div>
      <div className="site-header-inner">
        <Brand />

        <button
          type="button"
          className="nav-toggle-button"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen(value => !value)}
        >
          <span className={`menu-lines${open ? " is-open" : ""}`} aria-hidden="true"><i /><i /></span>
          {open ? "메뉴 닫기" : "메뉴"}
        </button>

        <nav id="site-nav" className={`site-nav${open ? " is-open" : ""}`} aria-label="주요 메뉴">
          {links.map(link => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `site-nav-link${isActive ? " is-active" : ""}`}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </NavLink>
          ))}
          <span className="site-nav-account">{utility}</span>
        </nav>
      </div>
    </header>
  );
}
