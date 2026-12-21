import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import Brand from "./Brand";

interface NavItem {
  to: string;
  label: string;
  mobileDesc: string;
  badge?: string;
  matchPaths?: string[];
  isLab?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "securities",
    label: "기본 증권",
    items: [
      { to: "/market", label: "증권/시장", mobileDesc: "국내외 시세, 금리, 환율" },
      {
        to: "/etf",
        label: "ETF/펀드",
        mobileDesc: "상품 탐색과 보수 비교",
        matchPaths: ["/etf", "/funds", "/compare"],
      },
    ],
  },
  {
    id: "lab",
    label: "나란 +@ 투자 실험실",
    items: [
      {
        to: "/quant",
        label: "투자 실험실",
        mobileDesc: "편향, 작도, 백테스트, 레짐 검증 허브",
        badge: "+@",
        matchPaths: ["/quant", "/predict", "/chart-lab", "/studio"],
        isLab: true,
      },
      { to: "/wealth", label: "자산/RA", mobileDesc: "HHI 집중도와 연 보수 점검" },
    ],
  },
  {
    id: "learn",
    label: "학습과 라운지",
    items: [
      { to: "/academy", label: "증권 아카데미", mobileDesc: "단계별 퀴즈와 파생 손익" },
      { to: "/glossary", label: "용어 사전", mobileDesc: "개념 해설과 공식 정리" },
      { to: "/community", label: "커뮤니티", mobileDesc: "실험 기록 공유와 라운지" },
      { to: "/pricing", label: "멤버십", mobileDesc: "무료 체험과 Pro 안내" },
    ],
  },
];

const LAB_SHORTCUTS = [
  { to: "/predict", label: "1. 편향 실험" },
  { to: "/chart-lab", label: "2. 차트 작도" },
  { to: "/studio", label: "3. 전략 백테스트" },
  { to: "/quant", label: "4. 레짐 모니터" },
];

/**
 * 상단 내비게이션: 기존 8개 라우트를 기본 증권, 투자 실험실(+@), 학습과 라운지 3개 시각 그룹으로 구분한다.
 */
export default function Header() {
  const { user, logout } = useAuth();
  const { resolved, toggle } = useTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const signOut = async () => {
    setOpen(false);
    try { await logout(); } catch { /* 로컬 세션은 이미 정리됨 */ }
    navigate("/");
  };

  const isItemActive = (item: NavItem, routerActive: boolean): boolean => {
    if (!item.matchPaths) return routerActive;
    return item.matchPaths.some(p => pathname === p || pathname.startsWith(`${p}/`));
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
          {NAV_GROUPS.map(group => (
            <div key={group.id} className={`site-nav-group is-${group.id}`}>
              <span className="site-nav-group-label">{group.label}</span>
              <div className="site-nav-group-links">
                {group.items.map(link => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={({ isActive }) => {
                      const active = isItemActive(link, isActive);
                      return `site-nav-link${link.isLab ? " is-lab" : ""}${active ? " is-active" : ""}`;
                    }}
                    onClick={() => setOpen(false)}
                  >
                    <span className="site-nav-link-main">
                      <span>{link.label}</span>
                      {link.badge && <span className="site-nav-lab-tag">{link.badge}</span>}
                    </span>
                    <span className="site-nav-desc">{link.mobileDesc}</span>
                  </NavLink>
                ))}
              </div>
              {group.id === "lab" && (
                <div className="site-nav-lab-sub" aria-label="투자 실험실 바로가기">
                  {LAB_SHORTCUTS.map(sub => (
                    <Link key={sub.to} to={sub.to} className="site-nav-lab-pill" onClick={() => setOpen(false)}>
                      {sub.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
          <span className="site-nav-account">{utility}</span>
        </nav>
      </div>
    </header>
  );
}
