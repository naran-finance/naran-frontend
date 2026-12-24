import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ACCOUNT, SECTIONS, SERVICE, locate, pageMatches, shownPages } from "../../content/nav";
import { useAuth } from "../../context/AuthContext";
import { useCapabilities } from "../../context/CapabilitiesContext";
import { ADMIN_ENABLED } from "../../lib/adminEnabled";
import Icon from "../Icon";
import ThemeButton from "./ThemeButton";
import { onOpenMenu, openSearch } from "./openers";

/** 전체 메뉴. 모든 기능을 구역별로 한 화면에 펼치고 맨 위에서 이름으로 거른다. 머리글과 아래 메뉴의 단추가 함께 연다. */
export default function AllMenu() {
  const { user, can, logout } = useAuth();
  const { data } = useCapabilities();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const sheet = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const here = locate(pathname);
  const wanted = query.trim();
  const close = () => sheet.current?.close();

  useEffect(() => onOpenMenu(() => { if (!sheet.current?.open) sheet.current?.showModal(); }), []);

  // 내 정보 화면에서 먼저 로그아웃하면 로그인 화면으로 밀려나므로 홈으로 옮긴 뒤에 끝낸다.
  const signOut = async () => {
    close();
    navigate("/");
    await logout();
  };
  const searchAll = () => {
    close();
    openSearch(wanted);
  };

  const groups = [...(user ? [ACCOUNT] : []), ...SECTIONS, SERVICE]
    .map(section => ({ section, pages: shownPages(section, data).filter(page => pageMatches(page, wanted)) }))
    .filter(group => group.pages.length > 0);

  return (
    <dialog
      ref={sheet}
      className="sheet"
      aria-label="전체 메뉴"
      onClose={() => setQuery("")}
      onClick={event => { if (event.target === sheet.current || (event.target as Element).closest("a")) close(); }}
    >
      <div className="sheet-in">
        <div className="sheet-head">
          <div className="sheet-title">
            <strong>{user ? `${user.name} 님` : "전체 메뉴"}</strong>
            <div>
              <ThemeButton />
              <button type="button" className="gnb-icon" aria-label="메뉴 닫기" onClick={close}><Icon name="close" size={22} /></button>
            </div>
          </div>
          <form
            className="sheet-find"
            role="search"
            onSubmit={event => {
              event.preventDefault();
              const first = sheet.current?.querySelector<HTMLElement>(".sheet-section a");
              if (wanted && first) first.click();
              else if (wanted) searchAll();
            }}
          >
            <Icon name="search" size={18} />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="적금 이자, 환율, 모의고사"
              aria-label="기능 찾기"
              autoComplete="off"
              enterKeyHint="search"
            />
          </form>
        </div>
        {!user && !wanted && (
          <div className="sheet-auth">
            <Link className="btn btn-primary" to="/login" state={{ tab: "signup" }} data-cta="menu-signup">회원가입</Link>
            <Link className="btn btn-secondary" to="/login">로그인</Link>
          </div>
        )}
        <p className="sheet-count" role="status">{wanted && (groups.length > 0 ? `맞는 기능 ${groups.reduce((sum, group) => sum + group.pages.length, 0)}개` : `‘${wanted}’에 맞는 기능이 없어요.`)}</p>
        {wanted && (
          <button type="button" className="sheet-deep" onClick={searchAll}>
            <Icon name="search" size={18} /><span>용어와 개념에서 ‘{wanted}’ 찾기</span><Icon name="next" size={18} />
          </button>
        )}
        <div className="sheet-sections">
          {groups.map(({ section, pages }) => (
            <section key={section.id} className="sheet-section" aria-label={section.label}>
              {/* 화면이 하나뿐인 구역은 같은 이름이 두 번 나오지 않게 제목을 뺀다. */}
              {section.pages.length > 1 && <h2>{section.label}</h2>}
              <ul>
                {pages.map(page => (
                  <li key={page.to}>
                    <Link to={page.to} state={{ from: pathname }} aria-current={page === here?.page ? "page" : undefined}><strong>{page.label}</strong><span>{page.desc}</span></Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        {!wanted && (user || (ADMIN_ENABLED && can("OVERVIEW_READ"))) && (
          <div className="sheet-foot">
            {ADMIN_ENABLED && can("OVERVIEW_READ") && <Link className="btn btn-secondary" to="/admin">운영 화면</Link>}
            {user && <button type="button" className="btn btn-secondary" onClick={signOut}>로그아웃</button>}
          </div>
        )}
      </div>
    </dialog>
  );
}
