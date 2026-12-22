import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import Brand from "./Brand";

interface NavItem {
  to: string;
  label: string;
  mobileDesc: string;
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
    label: "나란 투자 실험실",
    items: [
      {
        to: "/quant",
        label: "투자 실험실",
        mobileDesc: "편향, 작도, 백테스트, 레짐 검증 허브",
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
      { to: "/today", label: "오늘의 학습", mobileDesc: "하루 5문제와 연속 학습일" },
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

/** 전략을 구상하는 도란과 실시간 캔들·추세선 보드를 조합한 동적 SVG 아이콘. */
function LabStrategistIcon() {
  return (
    <svg className="lab-strategist-icon" viewBox="0 0 30 24" width="24" height="20" aria-hidden="true">
      {/* 전략 구상 중인 미니 도란 (좌측) */}
      <g className="lab-doran-head">
        <path d="M4.5 9.2 L3.2 4.2 C3.1 3.7 3.7 3.4 4.1 3.8 L7.5 6.8 Z" fill="var(--doran-body)" />
        <path d="M12.5 9.2 L13.8 4.2 C13.9 3.7 13.3 3.4 12.9 3.8 L9.5 6.8 Z" fill="var(--doran-body)" />
        <ellipse cx="8.5" cy="13.2" rx="6" ry="5.6" fill="var(--doran-body)" />
        <ellipse cx="8.5" cy="14.9" rx="4.4" ry="3.3" fill="var(--doran-ivory)" />
        <circle cx="6.5" cy="12.2" r="1.05" fill="var(--doran-ink)" />
        <circle cx="10.5" cy="12.2" r="1.05" fill="var(--doran-ink)" />
        <circle cx="8.5" cy="14.1" r="0.75" fill="var(--doran-dark)" />
        <ellipse cx="5.2" cy="14.4" rx="1" ry="0.6" fill="var(--doran-cheek)" opacity="0.8" />
        <ellipse cx="11.8" cy="14.4" rx="1" ry="0.6" fill="var(--doran-cheek)" opacity="0.8" />
      </g>
      {/* 전략 보드: 캔들 + 추세선 + 스파크 (우측) */}
      <g transform="translate(14.5, 6)">
        <rect x="0" y="0" width="13.5" height="12" rx="2.5" fill="var(--doran-dark)" />
        <rect x="1.3" y="1.3" width="10.9" height="9.4" rx="1.4" fill="var(--doran-ivory)" />
        <rect className="lab-candle-1" x="2.6" y="6.2" width="1.9" height="3.2" rx="0.5" fill="var(--doran-body)" />
        <rect className="lab-candle-2" x="5.7" y="4.3" width="1.9" height="5.1" rx="0.5" fill="var(--doran-acorn)" />
        <rect className="lab-candle-3" x="8.8" y="2.8" width="1.9" height="6.6" rx="0.5" fill="var(--doran-body)" />
        <path
          className="lab-trend-line"
          d="M2.5 7.8 L6.4 5.2 L10.3 3.2"
          fill="none"
          stroke="var(--doran-acorn)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {/* 반짝이는 전략 스파크 */}
      <path
        className="lab-spark"
        d="M24.2 1.2 L24.8 3.0 L26.6 3.6 L24.8 4.2 L24.2 6.0 L23.6 4.2 L21.8 3.6 L23.6 3.0 Z"
        fill="var(--doran-acorn)"
      />
    </svg>
  );
}

/**
 * 상단 내비게이션: 기존 8개 라우트를 기본 증권, 투자 실험실, 학습과 라운지 3개 시각 그룹으로 구분한다.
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
                      {link.isLab && <LabStrategistIcon />}
                      <span>{link.label}</span>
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
