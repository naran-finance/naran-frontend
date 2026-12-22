import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Notice from "../ui/Notice";

/**
 * 저장하지 않은 내용이 있을 때 앱 안의 링크를 누르면 옮기기 전에 한 번 묻는다.
 * 지금 라우터(BrowserRouter)에는 이동을 막는 기능이 없어 링크를 누르는 순간을 먼저 받는다. 뒤로 가기와 창 닫기는 막지 못한다.
 */
export default function LeaveGuard({ when }: { when: boolean }) {
  const navigate = useNavigate();
  const [to, setTo] = useState<string | null>(null);
  const link = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (!when) return;
    const hold = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest("a") : null;
      const elsewhere = event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
      if (!anchor || elsewhere || anchor.target === "_blank" || anchor.origin !== location.origin) return;
      if (anchor.pathname === location.pathname && anchor.search === location.search) return;
      event.preventDefault();
      event.stopPropagation();
      // 메뉴나 찾기 창에서 눌렀으면 그 창이 물음을 가린다.
      anchor.closest("dialog")?.close();
      link.current = anchor;
      setTo(anchor.pathname + anchor.search + anchor.hash);
    };
    document.addEventListener("click", hold, true);
    return () => {
      document.removeEventListener("click", hold, true);
      setTo(null);
    };
  }, [when]);

  if (to === null) return null;
  const stay = () => {
    setTo(null);
    link.current?.focus();
  };
  return (
    <div className="page-notice" role="alertdialog" aria-label="저장하지 않은 내용" onKeyDown={event => { if (event.key === "Escape") stay(); }}>
      <Notice tone="warn">
        저장하지 않은 내용이 있어요. 옮기면 사라져요.
        <span className="ad-actions">
          <button type="button" className="btn btn-primary btn-small" onClick={stay} autoFocus>계속 고치기</button>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => { setTo(null); navigate(to); }}>저장하지 않고 옮기기</button>
        </span>
      </Notice>
    </div>
  );
}
