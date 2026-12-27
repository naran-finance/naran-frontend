import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ACCOUNT, pageLabel } from "../../content/nav";
import { useAuth } from "../../context/AuthContext";
import { ADMIN_ENABLED } from "../../lib/adminEnabled";
import { formatReturnPath } from "../../lib/safeRedirect";
import Icon from "../Icon";
import { ProgressMenuLine } from "../progress/ProgressChip";

/** 로그인 전에는 로그인과 가입, 로그인 뒤에는 내 화면들을 펼쳐 보여 준다. */
export default function AccountMenu() {
  const { user, can, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // 펼친 화면을 떠나면 저절로 닫힌다.
  const open = openAt === location.key;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !box.current?.contains(event.target)) setOpenAt(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenAt(null);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!user) {
    const from = location.pathname === "/" ? undefined : formatReturnPath(location);
    return (
      <div className="gnb-auth">
        <Link to="/login" state={{ from }}>로그인</Link>
        <Link className="btn btn-primary btn-small" to="/login" state={{ from, tab: "signup" }} data-cta="header-signup">회원가입</Link>
      </div>
    );
  }

  // 내 정보 화면에서 먼저 로그아웃하면 로그인 화면으로 밀려나므로 홈으로 옮긴 뒤에 끝낸다.
  const signOut = async () => {
    setOpenAt(null);
    navigate("/");
    await logout();
  };

  return (
    <div ref={box} className="gnb-account">
      <button
        ref={button}
        type="button"
        className="gnb-account-button"
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={`${user.name} 님 메뉴`}
        onClick={() => setOpenAt(open ? null : location.key)}
      >
        <span className="gnb-avatar" aria-hidden="true">{user.name.charAt(0)}</span>
        <Icon name="down" size={18} />
      </button>
      {open && (
        <div id="account-menu" className="gnb-menu">
          <p>{user.name} 님</p>
          <ProgressMenuLine onNavigate={() => setOpenAt(null)} />
          <ul>
            {ACCOUNT.pages.map(page => <li key={page.to}><Link to={page.to} onClick={() => setOpenAt(null)}>{page.label}</Link></li>)}
            <li><Link to="/feedback" state={{ from: location.pathname }} onClick={() => setOpenAt(null)}>{pageLabel("/feedback")}</Link></li>
            {ADMIN_ENABLED && can("OVERVIEW_READ") && <li><Link to="/admin" onClick={() => setOpenAt(null)}>운영 화면</Link></li>}
            <li><button type="button" onClick={signOut}>로그아웃</button></li>
          </ul>
        </div>
      )}
    </div>
  );
}
