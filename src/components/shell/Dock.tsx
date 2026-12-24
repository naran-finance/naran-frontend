import { useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ACCOUNT, SECTIONS, SERVICE, locate, shownPages, type NavSection } from "../../content/nav";
import { useAuth } from "../../context/AuthContext";
import { useCapabilities } from "../../context/CapabilitiesContext";
import { ADMIN_ENABLED } from "../../lib/adminEnabled";
import Icon, { type IconName } from "../Icon";
import ThemeButton from "./ThemeButton";

const TABS: { id: NavSection["id"]; icon: IconName }[] = [
  { id: "today", icon: "calendar" },
  { id: "learn", icon: "book" },
  { id: "cert", icon: "award" },
  { id: "lab", icon: "flask" },
];

/** 좁은 화면 아래쪽 메뉴. 날마다 쓰는 네 구역과, 나머지를 모두 펼치는 전체 단추. 이름은 머리글과 같은 짧은 이름을 쓴다. */
export default function Dock() {
  const { user, can, logout } = useAuth();
  const { data } = useCapabilities();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const sheet = useRef<HTMLDialogElement>(null);
  const here = locate(pathname);
  const close = () => sheet.current?.close();
  const elsewhere = !!here && !TABS.some(tab => tab.id === here.section.id);

  // 내 정보 화면에서 먼저 로그아웃하면 로그인 화면으로 밀려나므로 홈으로 옮긴 뒤에 끝낸다.
  const signOut = async () => {
    close();
    navigate("/");
    await logout();
  };

  return (
    <>
      <nav className="dock" aria-label="빠른 메뉴">
        {TABS.map(tab => {
          const section = SECTIONS.find(item => item.id === tab.id)!;
          return (
            <Link key={tab.id} to={section.pages[0].to} aria-current={here?.section === section ? "true" : undefined}>
              <Icon name={tab.icon} size={22} />{section.short}
            </Link>
          );
        })}
        <button type="button" aria-haspopup="dialog" className={elsewhere ? "is-here" : undefined} onClick={() => sheet.current?.showModal()}>
          <Icon name="menu" size={22} />전체
        </button>
      </nav>

      <dialog
        ref={sheet}
        className="sheet"
        aria-label="전체 메뉴"
        onClick={event => { if (event.target === sheet.current || (event.target as Element).closest("a")) close(); }}
      >
        <div className="sheet-in">
          <div className="sheet-head">
            <strong>{user ? `${user.name} 님` : "전체 메뉴"}</strong>
            <div>
              <ThemeButton />
              <button type="button" className="gnb-icon" aria-label="메뉴 닫기" onClick={close}><Icon name="close" size={22} /></button>
            </div>
          </div>
          {!user && (
            <div className="sheet-auth">
              <Link className="btn btn-primary" to="/login" state={{ tab: "signup" }} data-cta="menu-signup">회원가입</Link>
              <Link className="btn btn-secondary" to="/login">로그인</Link>
            </div>
          )}
          {[...(user ? [ACCOUNT] : []), ...SECTIONS, SERVICE].map(section => {
            const pages = shownPages(section, data);
            return (
              <section key={section.id} className="sheet-section">
                {pages.length > 1 && <h2>{section.label}</h2>}
                <ul>
                  {pages.map(page => (
                    <li key={page.to}>
                      <Link to={page.to} state={{ from: pathname }} aria-current={page === here?.page ? "page" : undefined}><strong>{page.label}</strong><span>{page.desc}</span></Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          {ADMIN_ENABLED && can("OVERVIEW_READ") && <Link className="btn btn-secondary btn-block" to="/admin">운영 화면</Link>}
          {user && <button type="button" className="btn btn-secondary btn-block" onClick={signOut}>로그아웃</button>}
        </div>
      </dialog>
    </>
  );
}
