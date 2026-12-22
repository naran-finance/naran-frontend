import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatReturnPath } from "../lib/safeRedirect";
import Notice from "./ui/Notice";

/** 로그인이 끝났거나 비회원 기록을 옮긴 결과. 닫을 때까지 화면 아래에 남긴다. */
export default function AccountNotice() {
  const { notice, dismissNotice } = useAuth();
  const location = useLocation();
  // 로그인 화면은 같은 말을 입력 칸 위에 보여 준다.
  if (!notice || (notice.signIn && location.pathname === "/login")) return null;

  return (
    <div className="page-notice">
      <Notice
        tone={notice.tone}
        action={
          <>
            {notice.signIn && <Link className="btn btn-primary btn-small" to="/login" state={{ from: formatReturnPath(location) }}>로그인</Link>}
            <button type="button" className="btn btn-secondary btn-small" onClick={dismissNotice}>닫기</button>
          </>
        }
      >
        {notice.text}
      </Notice>
    </div>
  );
}
