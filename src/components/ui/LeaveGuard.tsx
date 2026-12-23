import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUnsaved } from "../../hooks/useUnsaved";
import Notice from "./Notice";

/**
 * 저장하지 않은 내용이 있을 때 앱 안의 링크를 누르거나 창을 닫으면 한 번 묻는다.
 * 지금 라우터(BrowserRouter)에는 이동을 막는 기능이 없어 링크를 누르는 순간을 먼저 받는다. 앱 안의 뒤로 가기는 막지 못한다.
 */
export default function LeaveGuard({ when, keptOnPage = false }: {
  when: boolean;
  /** 같은 화면 안에서 옮길 때는 쓰던 내용이 남아 있어 묻지 않는다. */
  keptOnPage?: boolean;
}) {
  useUnsaved(when);
  const navigate = useNavigate();
  const [to, setTo] = useState<string | null>(null);
  const link = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (!when) return;
    const hold = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest("a") : null;
      const elsewhere = event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
      if (!anchor || elsewhere || anchor.target === "_blank" || anchor.origin !== location.origin) return;
      if (anchor.pathname === location.pathname && (keptOnPage || anchor.search === location.search)) return;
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
  }, [when, keptOnPage]);

  if (to === null) return null;
  const stay = () => {
    setTo(null);
    link.current?.focus();
  };
  return (
    <div className="page-notice" role="alertdialog" aria-label="저장하지 않은 내용" onKeyDown={event => { if (event.key === "Escape") stay(); }}>
      <Notice tone="warn">
        저장하지 않은 내용이 있어요. 옮기면 사라져요.
        <span className="page-notice-actions">
          <button type="button" className="btn btn-primary btn-small" onClick={stay} autoFocus>계속 쓰기</button>
          <button type="button" className="btn btn-secondary btn-small" onClick={() => { setTo(null); navigate(to); }}>저장하지 않고 옮기기</button>
        </span>
      </Notice>
    </div>
  );
}
