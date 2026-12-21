import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { MAX_COMPARE, useShelf } from "../../context/ShelfContext";
import Header from "../Header";
import { Disclaimer } from "./ui";

function PlatformSubBar() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/funds?q=${encodeURIComponent(term)}` : "/funds");
  };
  return (
    <div className="platform-subbar">
      <div className="platform-subbar-in">
        <nav className="platform-subnav" aria-label="ETF/펀드 메뉴">
          <NavLink to="/etf" end>요약</NavLink>
          <NavLink to="/funds">상품 찾기</NavLink>
          <NavLink to="/compare">비교함</NavLink>
          <NavLink to="/guide">가이드</NavLink>
        </nav>
        <form className="platform-subsearch" role="search" onSubmit={submit}>
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="ETF/펀드 이름, 운용사, 테마 검색"
            aria-label="ETF/펀드 검색"
          />
          <button type="submit">찾기</button>
        </form>
      </div>
    </div>
  );
}

function WatchRail() {
  const { watch, toggleWatch, recent } = useShelf();
  return (
    <aside className="watch-rail" aria-label="관심 상품과 최근 본 상품">
      <div className="rail-head">
        <h3>관심</h3>
        <span>{watch.length}</span>
      </div>
      {watch.length === 0 ? (
        <p className="rail-empty">상품 옆 하트를 누르면 여기 모아 둡니다. 이 브라우저에만 저장돼요.</p>
      ) : (
        <ul>
          {watch.map((w) => (
            <li key={w.code}>
              <Link to={`/funds/${w.code}`}>{w.name}</Link>
              <button type="button" aria-label={`${w.name} 관심 해제`} onClick={() => toggleWatch(w)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {recent.length > 0 && (
        <>
          <div className="rail-head rail-sub">
            <h3>최근 본</h3>
          </div>
          <ul>
            {recent.map((r) => (
              <li key={r.code}>
                <Link to={`/funds/${r.code}`}>{r.name}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}

function CompareTray() {
  const { basket, toggleBasket, clearBasket } = useShelf();
  const navigate = useNavigate();
  if (basket.length === 0) return null;
  return (
    <div className="compare-tray" role="region" aria-label="비교 바구니">
      <div className="tray-in">
        <span className="tray-count">
          비교 <b>{basket.length}</b>/{MAX_COMPARE}
        </span>
        <div className="tray-items">
          {basket.map((b) => (
            <span key={b.code} className="tray-chip">
              {b.name}
              <button type="button" aria-label={`${b.name} 비교에서 빼기`} onClick={() => toggleBasket(b)}>
                ×
              </button>
            </span>
          ))}
        </div>
        <button type="button" className="text-btn" onClick={clearBasket}>
          비우기
        </button>
        <button
          type="button"
          className="solid-btn"
          disabled={basket.length < 2}
          onClick={() => navigate(`/compare?codes=${basket.map((b) => b.code).join(",")}`)}
        >
          {basket.length < 2 ? "하나 더 담아 주세요" : "비교하기"}
        </button>
      </div>
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const show = (m: string) => {
    setMsg(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 2200);
  };
  const node = msg ? (
    <div className="toast" role="status">
      {msg}
    </div>
  ) : null;
  return { show, node };
}

export default function Shell({ children, rail = true }: { children: ReactNode; rail?: boolean }) {
  return (
    <div className="platform-root">
      <Header />
      <div className="platform">
        <PlatformSubBar />
        <div className={`page-grid ${rail ? "with-rail" : ""}`}>
          <main className="page-main">{children}</main>
          {rail && <WatchRail />}
        </div>
        <footer className="site-footer">
          <div className="site-footer-in">
            <Disclaimer />
            <p className="footer-meta">
              데이터 출처와 기준일은 각 화면에 표시합니다, <Link to="/guide">가이드</Link>,{" "}
              <Link to="/about">서비스 소개</Link>, <Link to="/terms">이용약관</Link>,{" "}
              <Link to="/privacy">개인정보 처리방침</Link>
            </p>
            <p className="footer-meta">© 나란</p>
          </div>
        </footer>
        <CompareTray />
      </div>
    </div>
  );
}
