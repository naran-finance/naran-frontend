import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { fundsApi, type FundRow } from "../../api/funds";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import Logo from "./Logo";
import { price } from "../../lib/format";
import { ChangeText } from "./ui";

function SearchBox() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<FundRow[]>([]);
  const [active, setActive] = useState(-1);

  // "/" 키로 검색창에 바로 들어간다.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setItems([]);
      return;
    }
    let alive = true;
    const t = window.setTimeout(() => {
      fundsApi
        .list({ q: term, size: 6, sort: "netAssets" })
        .then((r) => alive && (setItems(r.items), setActive(-1)))
        .catch(() => alive && setItems([]));
    }, 180);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [q]);

  const go = (code: string) => {
    setOpen(false);
    setQ("");
    inputRef.current?.blur();
    navigate(`/funds/${code}`);
  };

  const searchAll = () => {
    const term = q.trim();
    if (!term) return;
    setOpen(false);
    navigate(`/funds?q=${encodeURIComponent(term)}`);
  };

  const submit = () => {
    if (active >= 0 && items[active]) return go(items[active].code);
    searchAll();
  };

  return (
    <div className="search" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="search-ic">
        <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        ref={inputRef}
        value={q}
        placeholder="ETF 이름, 운용사, 테마 검색"
        aria-label="상품 검색"
        role="combobox"
        aria-expanded={open && items.length > 0}
        aria-controls="search-list"
        onFocus={() => setOpen(true)}
        aria-activedescendant={active >= 0 && items[active] ? `search-opt-${items[active].code}` : undefined}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(items.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(-1, a - 1));
          } else if (e.key === "Enter") {
            submit();
          } else if (e.key === "Escape") {
            setOpen(false);
            inputRef.current?.blur();
          }
        }}
      />
      {!q && <kbd className="search-kbd">/</kbd>}
      {open && q.trim() && (
        <div className="search-pop" id="search-list" role="listbox">
          {items.length === 0 ? (
            <p className="search-empty">“{q.trim()}”에 맞는 상품이 없습니다.</p>
          ) : (
            items.map((it, i) => (
              <button
                key={it.code}
                id={`search-opt-${it.code}`}
                type="button"
                role="option"
                aria-selected={i === active}
                className={`search-item ${i === active ? "active" : ""}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(it.code)}
              >
                <span className="si-name">
                  {it.name}
                  <small>{it.manager}</small>
                </span>
                <span className="si-price">
                  {price(it.close)}
                  <ChangeText value={it.changeRate} />
                </span>
              </button>
            ))
          )}
          <button type="button" className="search-all" onMouseDown={(e) => e.preventDefault()} onClick={searchAll}>
            “{q.trim()}” 검색 결과 전체 보기
          </button>
        </div>
      )}
    </div>
  );
}

export default function SiteHeader() {
  const { user, logout } = useAuth();
  const { resolved, toggle } = useTheme();
  return (
    <header className="site-header">
      <div className="site-header-in">
        <Link to="/etf" className="brand" aria-label="나란 ETF 홈">
          <Logo />
        </Link>
        <nav className="site-nav" aria-label="주요 메뉴">
          <NavLink to="/etf" end>
            ETF 홈
          </NavLink>
          <NavLink to="/funds">ETF 찾기</NavLink>
          <NavLink to="/compare">비교</NavLink>
          <NavLink to="/guide">가이드</NavLink>
          <NavLink to="/">학습 홈</NavLink>
        </nav>
        <SearchBox />
        <div className="site-actions">
          <button
            type="button"
            className="theme-btn"
            onClick={toggle}
            aria-label={resolved === "dark" ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기"}
            title={resolved === "dark" ? "밝은 화면" : "어두운 화면"}
          >
            {resolved === "dark" ? (
              <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
                <circle cx="12" cy="12" r="4.2" fill="currentColor" />
                <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
                </g>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor" />
              </svg>
            )}
          </button>
          {user ? (
            <>
              <Link to="/history" className="ghost-link">
                내 진단
              </Link>
              <button type="button" className="ghost-link" onClick={logout}>
                로그아웃
              </button>
            </>
          ) : (
            <Link to="/login" className="login-btn">
              로그인
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
